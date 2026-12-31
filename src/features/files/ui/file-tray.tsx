"use client";

import { useId, useState } from "react";
import { ACCEPT, type FileInfo } from "../files.schema";
import { uploadFile } from "./upload-file";

/** One line per file. While it uploads we only know its name. */
type Item = { key: string; name: string; state: "uploading" } | { key: string; file: FileInfo };

const toItem = (file: FileInfo): Item => ({ key: file.id, file });

export function FileTray({ chatId, initial }: { chatId: string; initial: FileInfo[] }) {
  const [items, setItems] = useState<Item[]>(() => initial.map(toItem));
  const inputId = useId();

  /** Puts the finished file in the place of its "uploading" line. */
  function finish(key: string, file: FileInfo) {
    setItems((all) => all.map((item) => (item.key === key ? { key, file } : item)));
  }

  async function add(file: File) {
    const key = crypto.randomUUID();
    setItems((all) => [...all, { key, name: file.name, state: "uploading" }]);
    try {
      finish(key, await uploadFile(chatId, file));
    } catch (error) {
      const problem = error instanceof Error ? error.message : "The upload failed";
      const failed = { id: key, name: file.name, kind: "csv", profile: null } as const;
      finish(key, { ...failed, status: "failed", problem });
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 pt-3 text-sm">
      {/* A label is a real button for its input, so the ugly input itself can stay hidden. */}
      <label
        htmlFor={inputId}
        className="cursor-pointer rounded-lg border px-3 py-1 focus-within:outline-2"
      >
        Add files
        <input
          id={inputId}
          type="file"
          multiple
          accept={ACCEPT}
          className="sr-only"
          onChange={(event) => {
            for (const file of event.target.files ?? []) void add(file);
            event.target.value = ""; // so the same file can be chosen again after a fix
          }}
        />
      </label>
      <ul aria-label="Files" className="contents">
        {items.map((item) => (
          <li
            key={item.key}
            className="max-w-full rounded-lg bg-neutral-100 px-3 py-1 dark:bg-neutral-900"
          >
            {"file" in item ? <FileLine file={item.file} /> : `${item.name}: uploading…`}
          </li>
        ))}
      </ul>
    </div>
  );
}

function FileLine({ file }: { file: FileInfo }) {
  if (file.status === "failed") {
    return (
      <span role="alert" className="text-red-600">
        {file.name}: {file.problem}
      </span>
    );
  }
  if (!file.profile) {
    return (
      <a className="underline" href={`/api/files/${file.id}/original`} target="_blank">
        {file.name}
      </a>
    );
  }
  const { features, skipped } = file.profile;
  return (
    <span>
      {file.name}: {features.toLocaleString("en")} {features === 1 ? "place" : "places"}
      {skipped > 0 && `, ${skipped.toLocaleString("en")} without a position`}
    </span>
  );
}
