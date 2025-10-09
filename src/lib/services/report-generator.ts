import type { AnalysisReport } from "@/lib/types";

export function generateExecutiveReport(analysis: AnalysisReport): string {
  return [
    `# Analysis Report`,
    `Total: ${analysis.summary.totalEndpoints}`,
    `Passed: ${analysis.summary.passed}`,
    `Failed: ${analysis.summary.failed}`,
  ].join("\n");
}

// Legacy class wrapper for backward compatibility
export class ReportGenerator {
  generateExecutiveReport(analysis: AnalysisReport): string {
    return generateExecutiveReport(analysis);
  }
}

export default ReportGenerator;


