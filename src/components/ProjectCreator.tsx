"use client";
import { useState } from "react";

export function ProjectCreator({ onCreate }: { onCreate: (p: { name: string; description?: string }) => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  return (
    <div className="space-y-2 border rounded p-4">
      <div className="font-medium">Create New Project</div>
      <input className="w-full border rounded p-2" placeholder="Project name" value={name} onChange={(e) => setName(e.target.value)} />
      <input className="w-full border rounded p-2" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
      <button className="px-3 py-2 bg-black text-white rounded" onClick={() => onCreate({ name, description })} disabled={!name.trim()}>
        Start
      </button>
    </div>
  );
}

export default ProjectCreator;


