import { Suspense } from "react";
import { listPages, unpublishPageAction } from "@/features/builder/server";
import { requireUser } from "@/shared/auth/server";

export default function Page() {
  return (
    <section className="mx-auto max-w-2xl p-4">
      <h1 className="mb-4 text-2xl font-semibold">My pages</h1>
      <Suspense fallback={<p className="text-neutral-500">Loading…</p>}>
        <PageList />
      </Suspense>
    </section>
  );
}

async function PageList() {
  const user = await requireUser();
  const pages = await listPages(user.id);
  if (pages.length === 0) return <p className="text-neutral-500">No pages yet.</p>;
  return (
    <ul className="divide-y rounded-xl border">
      {pages.map((page) => (
        <li key={page.id} className="flex items-center gap-3 px-3 py-2">
          <span className="min-w-0 flex-1 truncate">{page.title}</span>
          {page.published ? (
            <>
              <a className="underline" href={`/p/${page.id}`} target="_blank" rel="noreferrer">
                Published
              </a>
              <form action={unpublishPageAction}>
                <input type="hidden" name="pageId" value={page.id} />
                <button className="rounded-lg border px-3 py-1">Unpublish</button>
              </form>
            </>
          ) : (
            <span className="text-neutral-500">Draft</span>
          )}
        </li>
      ))}
    </ul>
  );
}
