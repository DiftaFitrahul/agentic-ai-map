import { getToolName, type DynamicToolUIPart, type ToolUIPart } from "ai";
import {
  createdPageSchema,
  PageCard,
  PublishApproval,
  publishedPageSchema,
  publishPageSchema,
} from "@/features/builder";
import { MapSteps } from "@/features/maps";

type Props = {
  part: ToolUIPart | DynamicToolUIPart;
  busy: boolean;
  onApproval(approvalId: string, approved: boolean): void;
};

const WORKING: Record<string, string> = {
  createPage: "Building your page…",
  publishPage: "Publishing…",
  updateMap: "Drawing the next part…",
  listFiles: "Looking at your files…",
  readFile: "Reading the file…",
  readMap: "Looking at the map…",
};

export function ToolPart({ part, busy, onApproval }: Props) {
  const name = getToolName(part);
  switch (part.state) {
    case "approval-requested": {
      const input = publishPageSchema.safeParse(part.input);
      if (!input.success) return null;
      return (
        <PublishApproval
          pageId={input.data.pageId}
          disabled={busy}
          onAnswer={(approved) => onApproval(part.approval.id, approved)}
        />
      );
    }
    case "output-available": {
      if (name === "updateMap") return <MapSteps input={part.input} output={part.output} />;
      const created = createdPageSchema.safeParse(part.output);
      if (created.success) return <PageCard {...created.data} />;
      const published = publishedPageSchema.safeParse(part.output);
      if (!published.success) return null;
      return (
        <a className="underline" href={published.data.url} target="_blank" rel="noreferrer">
          Open the published page
        </a>
      );
    }
    case "output-error":
      return <p className="text-red-600">That step failed.</p>;
    case "output-denied":
      return <p className="text-neutral-500">You chose not to do this.</p>;
    default:
      return <p className="text-neutral-500">{WORKING[name] ?? "Working…"}</p>;
  }
}
