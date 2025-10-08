export interface APIEndpoint {
  method: string;
  path: string;
  filePath: string;
  handlerName?: string;
  middlewares?: string[];
  params?: Record<string, string>;
  query?: Record<string, string>;
  requestSchema?: RequestSchema;
}

export interface RequestSchema {
  required: string[];
  optional: string[];
  types: Record<string, string>;
}

export interface TestScenario {
  name: string;
  endpoint: APIEndpoint;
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

export interface PerformanceMetrics {
  endpoint: string;
  averageMs: number;
  p95Ms: number;
}

export type AuthScheme = "none" | "apiKey" | "jwt" | "oauth2";

export interface AuthConfig {
  scheme: AuthScheme;
  headerName?: string;
  token?: string;
  oauthTokenUrl?: string;
  clientId?: string;
  clientSecret?: string;
}

export interface ExecutionState {
  cookies?: Record<string, string>;
  headers?: Record<string, string>;
  vars?: Record<string, unknown>;
}

export interface RetryPolicy {
  maxAttempts: number;
  backoffMs: number;
}

export interface ExecutionPlanItem {
  scenario: TestScenario;
  dependsOn?: string[];
}

export interface ExecutionPlan {
  items: ExecutionPlanItem[];
  concurrency: number;
  auth?: AuthConfig;
  retry?: RetryPolicy;
}
