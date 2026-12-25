export function PageCard({ pageId, title }: { pageId: string; title: string }) {
  return (
    <figure className="overflow-hidden rounded-xl border">
      <figcaption className="border-b px-3 py-2 text-sm">{title}</figcaption>
      <iframe
        title={`Preview of ${title}`}
        src={`/api/pages/${pageId}/preview`}
        sandbox="allow-scripts"
        className="h-96 w-full bg-white"
      />
    </figure>
  );
}
