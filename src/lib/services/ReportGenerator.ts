import type { AnalysisReport } from "@/lib/types";

export class ReportGenerator {
  generateExecutiveReport(analysis: AnalysisReport): string {
    return [
      `# Analysis Report`,
      `Total: ${analysis.summary.totalEndpoints}`,
      `Passed: ${analysis.summary.passed}`,
      `Failed: ${analysis.summary.failed}`,
    ].join("\n");
  }
}

export default ReportGenerator;


