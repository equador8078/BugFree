"use client";
export function ProgressPanel({ percent, logs }: { percent: number; logs: string[] }) {
  return (
    <div className="space-y-2 border rounded p-4">
      <div className="font-medium">Progress</div>
      <div className="w-full bg-gray-200 rounded h-2">
        <div className="bg-black h-2 rounded" style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
      </div>
      <div className="text-xs text-gray-600 max-h-40 overflow-auto">
        {logs.slice(-10).map((l, i) => (
          <div key={i}>{l}</div>
        ))}
      </div>
    </div>
  );
}

export default ProgressPanel;


