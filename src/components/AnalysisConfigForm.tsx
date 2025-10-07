"use client";
import { useState } from "react";

export type AnalysisConfig = {
  analysisType: "standalone" | "migration";
  focusAreas: string[];
  apiTesting: boolean;
  performance: boolean;
  security: boolean;
  dataConsistency: boolean;
};

export function AnalysisConfigForm({ onChange }: { onChange: (cfg: AnalysisConfig) => void }) {
  const [cfg, setCfg] = useState<AnalysisConfig>({
    analysisType: "standalone",
    focusAreas: [],
    apiTesting: true,
    performance: true,
    security: true,
    dataConsistency: true,
  });

  function update<K extends keyof AnalysisConfig>(key: K, value: AnalysisConfig[K]) {
    const next = { ...cfg, [key]: value };
    setCfg(next);
    onChange(next);
  }

  return (
    <div className="space-y-3 border rounded p-4">
      <div className="font-medium">Analysis Configuration</div>
      <div className="flex gap-4">
        <label className="flex items-center gap-2"><input type="radio" checked={cfg.analysisType === "standalone"} onChange={() => update("analysisType", "standalone")} />Standalone</label>
        <label className="flex items-center gap-2"><input type="radio" checked={cfg.analysisType === "migration"} onChange={() => update("analysisType", "migration")} />Migration</label>
      </div>
      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2"><input type="checkbox" checked={cfg.apiTesting} onChange={(e) => update("apiTesting", e.target.checked)} />API Testing</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={cfg.performance} onChange={(e) => update("performance", e.target.checked)} />Performance</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={cfg.security} onChange={(e) => update("security", e.target.checked)} />Security</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={cfg.dataConsistency} onChange={(e) => update("dataConsistency", e.target.checked)} />Data Consistency</label>
      </div>
    </div>
  );
}

export default AnalysisConfigForm;


