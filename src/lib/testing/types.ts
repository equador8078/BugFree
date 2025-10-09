export interface TestScenario {
  name: string;
  endpoint: string;
  method: string;
  requestBody?: unknown;
  expectedStatus: number;
  assertions?: string[];
  tags?: string[];
}

export interface TestResult {
  scenarioName: string;
  endpoint: string;
  status: "pass" | "fail";
  httpStatus?: number;
  durationMs?: number;
  errorMessage?: string;
}

export interface TestGenerator {
  generateScenarios(endpoint: string, method: string): TestScenario[];
}

export interface TestRunner {
  execute(scenarios: TestScenario[], baseUrl: string): Promise<TestResult[]>;
}

export interface AuthConfig {
  scheme: "none" | "apiKey" | "jwt";
  headerName?: string;
  token?: string;
}

export interface ExecutionState {
  cookies: Record<string, string>;
  headers: Record<string, string>;
  vars?: Record<string, any>;
}

export interface RetryPolicy {
  maxAttempts: number;
  backoffMs: number;
}