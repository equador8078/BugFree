import axios, { AxiosRequestConfig } from "axios";
import type { AuthConfig, ExecutionState, RetryPolicy } from "../testing/types";
import type { ExecutionPlan } from "../api/types";
import type { TestResult } from "../testing/types";

export async function executeApiTests(plan: ExecutionPlan, baseUrl: string): Promise<TestResult[]> {
  const state: ExecutionState = { cookies: {}, headers: {} };
  const results: TestResult[] = [];
  const queue = [...plan.items];
  const concurrency = Math.max(1, plan.concurrency || 4);

  const runOne = async (idx: number) => {
    const item = queue[idx];
    if (!item) return;
    const { scenario } = item;
    const url = new URL(scenario.endpoint.path, baseUrl).toString();
    const method = scenario.endpoint.method.toLowerCase() as keyof typeof axios;
    const cfg: AxiosRequestConfig = { headers: { ...(state.headers || {}) } };

    // apply auth
    applyAuth(plan.auth, cfg);

    const attemptResult = await withRetry(async () => {
      const start = Date.now();
      try {
        // @ts-ignore axios index signature
        const resp = await (axios as any)[method](url, scenario.requestBody ?? {}, cfg);
        const durationMs = Date.now() - start;
        captureState(state, resp.headers, resp.data);
        return {
          scenarioName: scenario.name,
          endpoint: scenario.endpoint.path,
          status: resp.status === scenario.expectedStatus ? "pass" : "fail",
          httpStatus: resp.status,
          durationMs,
        } as TestResult;
      } catch (e: any) {
        const durationMs = Date.now() - start;
        const statusCode = e?.response?.status ?? 0;
        return {
          scenarioName: scenario.name,
          endpoint: scenario.endpoint.path,
          status: statusCode === scenario.expectedStatus ? "pass" : "fail",
          httpStatus: statusCode,
          durationMs,
          errorMessage: e?.message,
        } as TestResult;
      }
    }, plan.retry ?? { maxAttempts: 1, backoffMs: 250 });

    results.push(attemptResult);
  };

  const runners: Promise<void>[] = [];
  for (let i = 0; i < Math.min(concurrency, queue.length); i++) {
    runners.push(runOne(i));
  }
  await Promise.all(runners);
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

async function withRetry<T>(fn: () => Promise<T>, policy: { maxAttempts: number; backoffMs: number }): Promise<T> {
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

// Legacy class wrapper for backward compatibility
export class ApiTestingAgent {
  async execute(plan: ExecutionPlan, baseUrl: string): Promise<TestResult[]> {
    return executeApiTests(plan, baseUrl);
  }
}

export default ApiTestingAgent;


