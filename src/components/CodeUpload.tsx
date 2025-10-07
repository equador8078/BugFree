"use client";
import { useRef, useState } from "react";

export function CodeUpload() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selected, setSelected] = useState<string>("");

  function onPickClick() {
    inputRef.current?.click();
  }

  function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setSelected(`${files.length} file(s) selected`);
  }

  return (
    <div className="border rounded p-4 space-y-2">
      <input ref={inputRef} type="file" multiple className="hidden" onChange={onFiles} />
      <div className="flex items-center justify-between">
        <button className="px-3 py-2 bg-black text-white rounded" onClick={onPickClick}>
          Add Codebase (zip/folder)
        </button>
        <span className="text-sm text-gray-600">{selected}</span>
      </div>
    </div>
  );
}

export default CodeUpload;


