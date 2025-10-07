import type { AnalysisIssue, AnalysisReport, PerformanceMetrics, TestResult } from "@/lib/types";

export class ResultAnalyzer {
  analyzeTestResults(results: TestResult[]): AnalysisReport {
    const total = results.length;
    const failed = results.filter((r) => r.status === "fail");
    const passed = total - failed.length;
    const issues: AnalysisIssue[] = failed.map((f) => ({
      severity: (f.httpStatus && f.httpStatus >= 500 ? "critical" : "medium"),
      endpoint: f.endpoint,
      title: `Scenario failed: ${f.scenarioName}`,
      details: f.errorMessage,
    }));

    const perfByEndpoint = new Map<string, number[]>();
    for (const r of results) {
      if (!r.durationMs) continue;
      if (!perfByEndpoint.has(r.endpoint)) perfByEndpoint.set(r.endpoint, []);
      perfByEndpoint.get(r.endpoint)!.push(r.durationMs);
    }
    const performance: PerformanceMetrics[] = Array.from(perfByEndpoint.entries()).map(([endpoint, arr]) => {
      const sorted = [...arr].sort((a, b) => a - b);
      const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
      const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? sorted[sorted.length - 1];
      return { endpoint, averageMs: Math.round(avg), p95Ms: p95 };
    });

    return {
      summary: { totalEndpoints: total, passed, failed: failed.length },
      issues,
      performance,
      results,
    };
  }
}

export default ResultAnalyzer;


