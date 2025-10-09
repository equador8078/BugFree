import axios, { AxiosRequestConfig } from "axios";
import type { TestScenario, TestResult, AuthConfig, ExecutionState, RetryPolicy } from "./types";

export async function executeTests(scenarios: TestScenario[], baseUrl: string, auth?: AuthConfig, retry?: RetryPolicy): Promise<TestResult[]> {
  const state: ExecutionState = { cookies: {}, headers: {} };
  const results: TestResult[] = [];
  const concurrency = 4;

  const runOne = async (scenario: TestScenario) => {
    const url = new URL(scenario.endpoint, baseUrl).toString();
    const method = scenario.method.toLowerCase() as keyof typeof axios;
    const cfg: AxiosRequestConfig = { headers: { ...(state.headers || {}) } };

    // apply auth
    applyAuth(auth, cfg);

    const attemptResult = await withRetry(async () => {
      const start = Date.now();
      try {
        // @ts-ignore axios index signature
        const resp = await (axios as any)[method](url, scenario.requestBody ?? {}, cfg);
        const durationMs = Date.now() - start;
        captureState(state, resp.headers, resp.data);
        return {
          scenarioName: scenario.name,
          endpoint: scenario.endpoint,
          status: resp.status === scenario.expectedStatus ? "pass" : "fail",
          httpStatus: resp.status,
          durationMs,
        } as TestResult;
      } catch (e: any) {
        const durationMs = Date.now() - start;
        const statusCode = e?.response?.status ?? 0;
        return {
          scenarioName: scenario.name,
          endpoint: scenario.endpoint,
          status: statusCode === scenario.expectedStatus ? "pass" : "fail",
          httpStatus: statusCode,
          durationMs,
          errorMessage: e?.message,
        } as TestResult;
      }
    }, retry ?? { maxAttempts: 1, backoffMs: 250 });

    results.push(attemptResult);
  };

  // Execute scenarios with concurrency control
  const chunks = chunkArray(scenarios, concurrency);
  for (const chunk of chunks) {
    await Promise.all(chunk.map(runOne));
  }
  
  return results;
}

function applyAuth(auth: AuthConfig | undefined, cfg: AxiosRequestConfig) {
  if (!auth || auth.scheme === "none") return;
  if (auth.scheme === "apiKey" && auth.headerName && auth.token) {
    cfg.headers = { ...(cfg.headers || {}), [auth.headerName]: auth.token };
  }
  if (auth.scheme === "jwt" && auth.token) {
    cfg.headers = { ...(cfg.headers || {}), Authorization: `Bearer ${auth.token}` };
  }
}

function captureState(state: ExecutionState, headers: any, body: any) {
  if (!state.headers) state.headers = {};
  if (headers?.["set-cookie"]) {
    state.headers.Cookie = (headers["set-cookie"] as string[]).join("; ");
  }
  if (body && typeof body === "object" && body.token && typeof body.token === "string") {
    state.vars = { ...(state.vars || {}), token: body.token };
  }
}

async function withRetry<T>(fn: () => Promise<T>, policy: RetryPolicy): Promise<T> {
  let lastErr: any;
  for (let attempt = 1; attempt <= Math.max(1, policy.maxAttempts); attempt++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      if (attempt < policy.maxAttempts) {
        await new Promise((r) => setTimeout(r, policy.backoffMs * attempt));
        continue;
      }
    }
  }
  throw lastErr;
}

function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

// Legacy class wrapper for backward compatibility
export class ApiTestingAgent {
  async execute(scenarios: TestScenario[], baseUrl: string, auth?: AuthConfig, retry?: RetryPolicy): Promise<TestResult[]> {
    return executeTests(scenarios, baseUrl, auth, retry);
  }
}

export default ApiTestingAgent;
