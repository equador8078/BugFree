import type { APIEndpoint, TestScenario } from "@/lib/types";

export class TestScenarioGenerator {
  generateTestScenarios(endpoint: APIEndpoint): TestScenario[] {
    const scenarios: TestScenario[] = [];
    scenarios.push({
      name: `Happy path ${endpoint.method} ${endpoint.path}`,
      endpoint,
      expectedStatus: 200,
      assertions: ["response time < 1000ms"],
      tags: ["happy-path"],
    });
    scenarios.push({
      name: `Invalid input ${endpoint.method} ${endpoint.path}`,
      endpoint,
      requestBody: { invalid: true },
      expectedStatus: 400,
      tags: ["negative"],
    });
    return scenarios;
  }
}

export default TestScenarioGenerator;


