import { executeFullAnalysisPipeline } from "../lib/orchestrator/analysis-orchestrator";

describe("smoke", () => {
  it("has analysis pipeline function", () => {
    expect(executeFullAnalysisPipeline).toBeTruthy();
    expect(typeof executeFullAnalysisPipeline).toBe('function');
  });
  it("has semantic indexing function", async () => {
    const { indexCodebase } = await import("../lib/semantic");
    expect(indexCodebase).toBeTruthy();
    expect(typeof indexCodebase).toBe('function');
  });
});
