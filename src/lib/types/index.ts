export type Framework =
  | "nextjs"
  | "express"
  | "vue"
  | "nuxt"
  | "sveltekit"
  | "remix"
  | "angular"
  | "unknown";

export interface RouteFile {
  absolutePath: string;
  relativePath: string;
  type: string;
  methods: string[];
  isDynamic: boolean;
  framework: Framework;
}

export interface ProjectStructure {
  rootPath: string;
  framework: Framework;
  routeFiles: RouteFile[];
  metadata?: {
    packageManager: string;
    hasTypescript: boolean;
    frameworkVersion: string;
  };
}

export interface RouteDefinition {
  method: string; // GET, POST, ...
  path: string;   // /api/users/:id
  filePath: string;
  handlerName?: string;
}

export interface APIRoute extends RouteDefinition {
  middlewares?: string[];
}

export interface APIEndpoint extends APIRoute {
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
  headerName?: string; // e.g., Authorization or X-API-Key
  token?: string;
  oauthTokenUrl?: string;
  clientId?: string;
  clientSecret?: string;
}

export interface ExecutionState {
  cookies?: Record<string, string>;
  headers?: Record<string, string>;
  vars?: Record<string, unknown>; // dynamic values captured from responses
}

export interface RetryPolicy {
  maxAttempts: number;
  backoffMs: number;
}

export interface ExecutionPlanItem {
  scenario: TestScenario;
  dependsOn?: string[]; // scenario names this one depends on
}

export interface ExecutionPlan {
  items: ExecutionPlanItem[];
  concurrency: number;
  auth?: AuthConfig;
  retry?: RetryPolicy;
}

export interface AnalysisIssue {
  severity: "critical" | "high" | "medium" | "low";
  endpoint: string;
  title: string;
  details?: string;
}

export interface PrioritizedIssue extends AnalysisIssue {
  score: number; // higher => more urgent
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

export interface PostmanCollection {
  info: { name: string; schema?: string };
  item: unknown[];
}

export interface FullReport {
  analysis: AnalysisReport;
  generatedAt: string;
}

export interface Codebase {
  name: string;
  path: string;
}

export interface MigrationReport {
  differences: string[];
  regressions: AnalysisIssue[];
}

export interface CodeAnalysis {
  patterns: string[];
  antipatterns: string[];
}

export interface FixSuggestion {
  title: string;
  description: string;
  diff?: string;
}

export interface Progress {
  percent: number;
  logs: string[];
}


