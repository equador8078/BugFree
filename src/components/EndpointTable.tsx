export type EndpointRow = {
  method: string;
  path: string;
  status?: string;
  issues?: number;
};

export function EndpointTable({ rows }: { rows: EndpointRow[] }) {
  return (
    <div className="border rounded">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left bg-gray-50">
            <th className="p-2">Method</th>
            <th className="p-2">Endpoint</th>
            <th className="p-2">Status</th>
            <th className="p-2">Issues</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t">
              <td className="p-2 font-mono">{r.method}</td>
              <td className="p-2 font-mono">{r.path}</td>
              <td className="p-2">{r.status ?? "—"}</td>
              <td className="p-2">{r.issues ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default EndpointTable;


