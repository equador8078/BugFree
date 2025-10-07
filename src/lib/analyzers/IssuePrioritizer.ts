import type { AnalysisIssue, PrioritizedIssue } from "@/lib/types";

export class IssuePrioritizer {
  prioritizeIssues(issues: AnalysisIssue[]): PrioritizedIssue[] {
    return issues
      .map((i) => ({
        ...i,
        score: this.score(i),
      }))
      .sort((a, b) => b.score - a.score);
  }

  private score(issue: AnalysisIssue): number {
    const base = issue.severity === "critical" ? 100 : issue.severity === "high" ? 70 : issue.severity === "medium" ? 40 : 10;
    const lengthPenalty = Math.min(20, (issue.details?.length ?? 0) / 20);
    return base + lengthPenalty;
  }
}

export default IssuePrioritizer;


