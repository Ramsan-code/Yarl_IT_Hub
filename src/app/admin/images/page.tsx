"use client";

import { useRef, useState } from "react";

export default function AdminImagesPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);

  return (
    <div className="p-5 md:p-8">
      <div>
        <p className="text-sm text-[#66766f]">Media library</p>
        <h1 className="mt-1 text-3xl font-semibold">Images</h1>
      </div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="mt-8 w-full rounded-[24px] border-2 border-dashed border-[#17332d]/15 bg-white px-6 py-16 text-center"
      >
        <strong className="block text-lg">Drop photos here</strong>
        <span className="mt-2 block text-sm text-[#66766f]">
          JPG, PNG, WebP or HEIC · 10 MB maximum
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic"
        multiple
        className="hidden"
        onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
      />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {files.map((file) => (
          <article
            key={file.name}
            className="rounded-[20px] border border-[#17332d]/8 bg-white p-4"
          >
            <p className="truncate text-sm font-semibold">{file.name}</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#edf3ef]">
              <div className="h-full w-1/3 rounded-full bg-[#e66c45]" />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
