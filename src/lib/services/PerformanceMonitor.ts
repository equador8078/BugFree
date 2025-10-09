import type { PerformanceMetrics } from "@/lib/types";

export async function measureEndpointPerformance(endpoint: string, durations: number[]): Promise<PerformanceMetrics> {
  const sorted = [...durations].sort((a, b) => a - b);
  const avg = durations.reduce((a, b) => a + b, 0) / Math.max(1, durations.length);
  const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? sorted[sorted.length - 1] ?? 0;
  return { endpoint, averageMs: Math.round(avg), p95Ms: p95 };
}

// Legacy class wrapper for backward compatibility
export class PerformanceMonitor {
  async measureEndpointPerformance(endpoint: string, durations: number[]): Promise<PerformanceMetrics> {
    return measureEndpointPerformance(endpoint, durations);
  }
}

export default PerformanceMonitor;


