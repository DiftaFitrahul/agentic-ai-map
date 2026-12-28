import type { MapSpec } from "@/shared/map/map.schema";

const byId = (id: string) => document.getElementById(id)!;

/**
 * The HTML on top of the map. Text always goes in with `textContent`never `innerHTML`:
 * titles, legends and data can hold anything, including <script>.
 */
export function showOverlay(map: MapSpec) {
  byId("title").textContent = map.heading?.title ?? "";
  byId("subtitle").textContent = map.heading?.subtitle ?? "";
  byId("heading").hidden = !map.heading;

  byId("legend").hidden = map.legend.length === 0;
  byId("legend").replaceChildren(
    ...map.legend.map(({ label, color }) => {
      const item = document.createElement("li");
      const swatch = document.createElement("span");
      swatch.classList = "swatch";
      swatch.style.backgroundColor = color;
      item.append(swatch, label); // a string becomes plain text
      return item;
    }),
  );
}

/** The small line that says what is happening, for example "Drawing Coffee shops" */
export function showCaption(text: string) {
  byId("caption").textContent = text;
  byId("caption").hidden = !text;
}

export function popupContent(
  popup: MapSpec["popups"][number],
  properties: Record<string, unknown>,
): HTMLElement {
  const box = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = String(properties[popup.title] ?? "No name");
  box.append(title);

  const list = document.createElement("dl");
  for (const field of popup.fields) {
    const name = document.createElement("dt");
    const value = document.createElement("dd");
    name.textContent = field;
    value.textContent = String(properties[field] ?? "-");
    list.append(name, value);
  }
  box.append(list);
  return box;
}
