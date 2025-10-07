import axios from "axios";
import type { TestResult, TestScenario } from "@/lib/types";

export class TestRunnerService {
  async executeTests(scenarios: TestScenario[], baseUrl: string): Promise<TestResult[]> {
    const results: TestResult[] = [];
    for (const s of scenarios) {
      const url = new URL(s.endpoint.path, baseUrl).toString();
      const start = Date.now();
      try {
        const method = s.endpoint.method.toLowerCase();
        const resp = await (axios as any)[method](url, s.requestBody ?? {});
        const durationMs = Date.now() - start;
        results.push({
          scenarioName: s.name,
          endpoint: s.endpoint.path,
          status: resp.status === s.expectedStatus ? "pass" : "fail",
          httpStatus: resp.status,
          durationMs,
        });
      } catch (e: any) {
        const durationMs = Date.now() - start;
        const statusCode = e?.response?.status ?? 0;
        results.push({
          scenarioName: s.name,
          endpoint: s.endpoint.path,
          status: statusCode === s.expectedStatus ? "pass" : "fail",
          httpStatus: statusCode,
          durationMs,
          errorMessage: e?.message,
        });
      }
    }
    return results;
  }
}

export default TestRunnerService;


