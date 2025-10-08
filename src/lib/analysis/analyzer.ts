import type { TestResult, AnalysisIssue, AnalysisReport, PerformanceMetrics } from "./types";

export class ResultAnalyzer {
  analyzeTestResults(results: TestResult[]): AnalysisReport {
    const passed = results.filter(r => r.status === "pass");
    const failed = results.filter(r => r.status === "fail");
    
    const issues = this.identifyIssues(results);
    const performance = this.calculatePerformanceMetrics(results);
    
    return {
      summary: {
        totalEndpoints: this.getUniqueEndpoints(results).length,
        passed: passed.length,
        failed: failed.length,
      },
      issues,
      performance,
      results
    };
  }

  private identifyIssues(results: TestResult[]): AnalysisIssue[] {
    const issues: AnalysisIssue[] = [];
    const failedResults = results.filter(r => r.status === "fail");
    
    for (const result of failedResults) {
      if (result.httpStatus === 500) {
        issues.push({
          severity: "critical",
          endpoint: result.endpoint,
          title: "Internal Server Error",
          details: result.errorMessage || "Server returned 500 status"
        });
      } else if (result.httpStatus === 401) {
        issues.push({
          severity: "high",
          endpoint: result.endpoint,
          title: "Authentication Required",
          details: "Endpoint requires authentication but none provided"
        });
      } else if (result.httpStatus === 404) {
        issues.push({
          severity: "medium",
          endpoint: result.endpoint,
          title: "Endpoint Not Found",
          details: "Route may be incorrectly configured"
        });
      } else if (result.httpStatus === 400) {
        issues.push({
          severity: "medium",
          endpoint: result.endpoint,
          title: "Bad Request",
          details: "Request validation failed"
        });
      } else if (result.durationMs && result.durationMs > 5000) {
        issues.push({
          severity: "high",
          endpoint: result.endpoint,
          title: "Performance Issue",
          details: `Response time ${result.durationMs}ms exceeds threshold`
        });
      }
    }
    
    return issues;
  }

  private calculatePerformanceMetrics(results: TestResult[]): PerformanceMetrics[] {
    const endpointGroups = this.groupByEndpoint(results);
    const metrics: PerformanceMetrics[] = [];
    
    for (const [endpoint, endpointResults] of endpointGroups) {
      const durations = endpointResults
        .map(r => r.durationMs)
        .filter((d): d is number => d !== undefined);
      
      if (durations.length > 0) {
        const averageMs = durations.reduce((sum, d) => sum + d, 0) / durations.length;
        const sortedDurations = durations.sort((a, b) => a - b);
        const p95Index = Math.floor(sortedDurations.length * 0.95);
        const p95Ms = sortedDurations[p95Index] || averageMs;
        
        metrics.push({
          endpoint,
          averageMs: Math.round(averageMs),
          p95Ms: Math.round(p95Ms)
        });
      }
    }
    
    return metrics;
  }

  private getUniqueEndpoints(results: TestResult[]): string[] {
    return [...new Set(results.map(r => r.endpoint))];
  }

  private groupByEndpoint(results: TestResult[]): Map<string, TestResult[]> {
    const groups = new Map<string, TestResult[]>();
    
    for (const result of results) {
      if (!groups.has(result.endpoint)) {
        groups.set(result.endpoint, []);
      }
      groups.get(result.endpoint)!.push(result);
    }
    
    return groups;
  }
}

export default ResultAnalyzer;
