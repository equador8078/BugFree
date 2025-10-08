import type { TestScenario } from "./types";

export class TestScenarioGenerator {
  generateTestScenarios(endpoint: string, method: string): TestScenario[] {
    const scenarios: TestScenario[] = [];
    
    // Happy path scenario
    scenarios.push({
      name: `Happy path ${method} ${endpoint}`,
      endpoint,
      method,
      expectedStatus: this.getExpectedStatus(method),
      assertions: ["response time < 1000ms", "valid JSON response"],
      tags: ["happy-path"],
    });
    
    // Invalid input scenario
    scenarios.push({
      name: `Invalid input ${method} ${endpoint}`,
      endpoint,
      method,
      requestBody: { invalid: true },
      expectedStatus: 400,
      tags: ["negative"],
    });
    
    // Unauthorized scenario (for protected endpoints)
    if (this.isProtectedEndpoint(endpoint)) {
      scenarios.push({
        name: `Unauthorized ${method} ${endpoint}`,
        endpoint,
        method,
        expectedStatus: 401,
        tags: ["auth", "negative"],
      });
    }
    
    // Method not allowed scenario
    if (method === 'GET') {
      scenarios.push({
        name: `Method not allowed POST ${endpoint}`,
        endpoint,
        method: 'POST',
        requestBody: {},
        expectedStatus: 405,
        tags: ["method-validation"],
      });
    }
    
    return scenarios;
  }

  private getExpectedStatus(method: string): number {
    switch (method.toUpperCase()) {
      case 'GET': return 200;
      case 'POST': return 201;
      case 'PUT': return 200;
      case 'PATCH': return 200;
      case 'DELETE': return 204;
      default: return 200;
    }
  }

  private isProtectedEndpoint(endpoint: string): boolean {
    const protectedPatterns = [
      '/admin',
      '/user',
      '/profile',
      '/settings',
      '/dashboard'
    ];
    
    return protectedPatterns.some(pattern => endpoint.includes(pattern));
  }
}

export default TestScenarioGenerator;
