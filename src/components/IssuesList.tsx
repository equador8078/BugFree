export type IssueItem = { severity: "critical" | "high" | "medium" | "low"; endpoint: string; title: string };

const badge: Record<IssueItem["severity"], string> = {
  critical: "bg-red-600",
  high: "bg-orange-500",
  medium: "bg-amber-400",
  low: "bg-green-500",
};

export function IssuesList({ issues }: { issues: IssueItem[] }) {
  return (
    <div className="space-y-2">
      {issues.map((i, idx) => (
        <div key={idx} className="border rounded p-3 flex items-center justify-between">
          <div>
            <div className="font-medium">{i.title}</div>
            <div className="text-xs text-gray-600 font-mono">{i.endpoint}</div>
          </div>
          <span className={`text-white text-xs px-2 py-1 rounded ${badge[i.severity]}`}>{i.severity.toUpperCase()}</span>
        </div>
      ))}
    </div>
  );
}

export default IssuesList;


