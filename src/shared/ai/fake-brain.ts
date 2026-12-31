import type { LanguageModel } from "ai";

export type ModelV4 = Extract<LanguageModel, { specificationVersion: "v4" }>;
export type CallOptions = Parameters<ModelV4["doStream"]>[0];
type Call = { tool: string; input: object };
export type Reply = { text: string } | Call;

const PAGE = `<!doctype html><html><body style="font-family:system-ui;padding:3rem">
<h1>Kopi Senja</h1><p>Fresh coffee, slow evenings.</p>
<button onclick="this.textContent='Thanks!'">Order</button></body></html>`;

const shop = (name: string, cups: number, lng: number, lat: number) => ({
  type: "Feature",
  properties: { name, cups },
  geometry: { type: "Point", coordinates: [lng, lat] },
});

const layer = (paint: object) => ({
  kind: "layer",
  layer: { id: "shops", source: "shops", type: "circle", label: "Coffee shops", paint },
});

/** Three calls, like a real agent that builds in small groups. */
const MAP_CALLS: object[] = [
  {
    steps: [
      { kind: "heading", heading: { title: "Coffee in Yogyakarta", subtitle: "Estimates" } },
      {
        kind: "source",
        source: {
          id: "shops",
          data: {
            type: "FeatureCollection",
            features: [
              shop("Kopi Tugu", 80, 110.3671, -7.7829),
              shop("Kopi Malioboro", 210, 110.3658, -7.7926),
              shop("Kopi Kraton", 120, 110.3642, -7.8053),
            ],
          },
        },
      },
      { kind: "view", view: { fit: "shops" } },
    ],
  },
  { steps: [layer({ "circle-radius": 12, "circle-color": "#d9480f" })] },
  {
    steps: [
      { kind: "popup", popup: { layer: "shops", title: "name", fields: ["cups"] } },
      { kind: "legend", legend: [{ label: "Coffee shop", color: "#d9480f" }] },
      { kind: "view", view: { center: { lng: 110.3658, lat: -7.7926 }, zoom: 13 } },
    ],
  },
];

/** A blue area. Only `layout` changes, so the null bug can be compared with the normal case. */
const areaFill = (layout: object | null) => ({
  steps: [
    {
      kind: "source",
      source: {
        id: "area",
        data: {
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: { name: "Area" },
              geometry: {
                type: "Polygon",
                coordinates: [
                  [
                    [110.36, -7.79],
                    [110.37, -7.79],
                    [110.37, -7.8],
                    [110.36, -7.79],
                  ],
                ],
              },
            },
          ],
        },
      },
    },
    {
      kind: "layer",
      layer: {
        id: "area-fill",
        source: "area",
        type: "fill",
        label: "Area",
        paint: { "fill-color": "#1677ff" },
        layout,
      },
    },
  ],
});

type Script = { when: RegExp; calls: (prompt: string) => Reply[] };
/** A map from an uploaded file, coloured by its column "cups". */
function fileMap(fileId: string): object[] {
  const color = ["step", ["get", "cups"], "#ffd8a8", 100, "#d9480f"];
  return [
    {
      steps: [
        { kind: "heading", heading: { title: "My shops" } },
        { kind: "source", source: { id: "shops", fileId } },
        { kind: "view", view: { fit: "shops" } },
      ],
    },
    {
      steps: [
        layer({ "circle-radius": 14, "circle-color": color }),
        { kind: "popup", popup: { layer: "shops", title: "name", fields: ["cups"] } },
        { kind: "legend", legend: [{ label: "100 cups or more", color: "#d9480f" }] },
      ],
    },
  ];
}

const updateMap = (input: object): Call => ({ tool: "updateMap", input });

/** The first match wins. A script makes its calls one by one, and then says "Done". */
const SCRIPTS: Script[] = [
  {
    // A wrong property first, so we can see the agent repair its own mistake.
    when: /broken map/i,
    calls: () => {
      const [first, ...rest] = MAP_CALLS.map(updateMap);
      return [first!, updateMap({ steps: [layer({ "circle-colour": "#d9480f" })] }), ...rest];
    },
  },
  {
    when: /map.*(my|data|file)/i,
    calls: (prompt) => [
      { tool: "listFiles", input: {} },
      ...fileMap(prompt.match(/file_[\w-]+/g)?.at(-1) ?? "file_none").map(updateMap),
    ],
  },
  // OpenAI strict mode sends null for "not set". Mastra cleans it on the server, the browser gets it raw.
  { when: /null layout/i, calls: () => [updateMap(areaFill(null))] },
  { when: /empty layout/i, calls: () => [updateMap(areaFill({}))] },
  { when: /map/i, calls: () => MAP_CALLS.map(updateMap) },
  {
    when: /read/i,
    calls: (prompt) => {
      const fileId = prompt.match(/file_[\w-]+/g)?.at(-1) ?? "file_none";
      return [
        { tool: "listFiles", input: {} },
        { tool: "readFile", input: { fileId, question: "What is in it?" } },
      ];
    },
  },
  {
    when: /publish/i,
    calls: (prompt) => {
      const pageId = prompt.match(/page_[\w-]+/g)?.at(-1);
      // Like a real model: without a page, ask instead of guessing an id.
      if (!pageId) return [{ text: "Which page? Let's make one first." }];
      return [{ tool: "publishPage", input: { pageId } }];
    },
  },
  {
    when: /website|page/i,
    calls: () => [{ tool: "createPage", input: { title: "Kopi Senja", html: PAGE } }],
  },
];

/** What the user said last, and how many tool results came back since then. */
function readTurn(prompt: CallOptions["prompt"]) {
  const start = prompt.findLastIndex((message) => message.role === "user");
  const message = prompt[start];
  const text =
    message?.role === "user"
      ? message.content.map((part) => (part.type === "text" ? part.text : "")).join(" ")
      : "";
  const file = message?.role === "user" && message.content.find((part) => part.type === "file");
  return { text, file, results: prompt.slice(start + 1).filter((m) => m.role === "tool").length };
}

/** Decides what the "AI" does next. */
export function think({ prompt, tools }: CallOptions): Reply {
  const { text, file, results } = readTurn(prompt);
  if (file) return { text: `I can see one file of the type ${file.mediaType}.` };
  if (/fail/i.test(text)) throw new Error("Fake provider is down");
  if (/slow/i.test(text)) return { text: "tick ".repeat(200) };

  // A tool that refused (e.g. "Page not found") ends the script, and the user hears why.
  const last = prompt.at(-1);
  const error =
    last?.role === "tool" && JSON.stringify(last.content).match(/"error":"([^"]+)"/)?.[1];
  if (error) return { text: `Sorry, that didn't work: ${error}.` };

  const script = SCRIPTS.find(({ when }) => when.test(text));
  if (!script || !tools?.length) return { text: `You said: ${text}` };
  return script.calls(JSON.stringify(prompt))[results] ?? { text: "Done. Anything else?" };
}
