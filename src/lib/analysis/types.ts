export interface AnalysisIssue {
  severity: "critical" | "high" | "medium" | "low";
  endpoint: string;
  title: string;
  details?: string;
}

export interface PrioritizedIssue extends AnalysisIssue {
  score: number;
}

export interface AnalysisReport {
  summary: {
    totalEndpoints: number;
    passed: number;
    failed: number;
  };
  issues: AnalysisIssue[];
  performance: PerformanceMetrics[];
  results: TestResult[];
}

export interface PerformanceMetrics {
  endpoint: string;
  averageMs: number;
  p95Ms: number;
}

export interface TestResult {
  scenarioName: string;
  endpoint: string;
  status: "pass" | "fail";
  httpStatus?: number;
  durationMs?: number;
  errorMessage?: string;
}

export interface FullReport {
  analysis: AnalysisReport;
  generatedAt: string;
  llmContext?: any;
}
