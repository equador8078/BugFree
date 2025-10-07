"use client";
import ProjectCreator from "@/components/ProjectCreator";
import AnalysisConfigForm, { AnalysisConfig } from "@/components/AnalysisConfigForm";
import ProgressPanel from "@/components/ProgressPanel";
import EndpointTable from "@/components/EndpointTable";
import IssuesList from "@/components/IssuesList";

export default function DashboardPage() {
  const endpoints = [
    { method: "GET", path: "/api/users", status: "🟡", issues: 2 },
    { method: "POST", path: "/api/orders", status: "🟢", issues: 0 },
  ];
  const issues = [
    { severity: "critical", endpoint: "/api/users", title: "SQL injection risk" },
    { severity: "medium", endpoint: "/api/orders", title: "Missing 4xx handling" },
  ];
  function handleCreate(p: { name: string; description?: string }) {
    console.log("create", p);
  }
  function handleConfigChange(_cfg: AnalysisConfig) {
    // no-op for now
  }
  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <ProjectCreator onCreate={handleCreate} />
      <AnalysisConfigForm onChange={handleConfigChange} />
      <ProgressPanel percent={35} logs={["Scanning codebase...", "Endpoints discovered: 12"]} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <div className="mb-2 font-medium">Endpoints</div>
          <EndpointTable rows={endpoints} />
        </div>
        <div>
          <div className="mb-2 font-medium">Issues</div>
          <IssuesList issues={issues as any} />
        </div>
      </div>
    </div>
  );
}


