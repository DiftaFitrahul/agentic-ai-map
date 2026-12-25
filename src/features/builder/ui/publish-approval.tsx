export function PublishApproval(props: {
  pageId: string;
  disabled: boolean;
  onAnswer(approved: boolean): void;
}) {
  return (
    <div role="group" aria-label="Approval needed" className="rounded-xl border p-3">
      <p>
        Publish <code>{props.pageId}</code>? Anyone with the link will be able to see it.
      </p>
      <div className="mt-2 flex gap-2">
        <button
          className="rounded-lg border px-3 py-1"
          disabled={props.disabled}
          onClick={() => props.onAnswer(true)}
        >
          Publish
        </button>
        <button
          className="rounded-lg border px-3 py-1"
          disabled={props.disabled}
          onClick={() => props.onAnswer(false)}
        >
          Don&apos;t publish
        </button>
      </div>
    </div>
  );
}
