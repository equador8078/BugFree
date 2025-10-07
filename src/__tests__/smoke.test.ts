import TestingOrchestrator from "@/lib/orchestrators/TestingOrchestrator";

describe("smoke", () => {
  it("constructs orchestrator", () => {
    const orch = new TestingOrchestrator();
    expect(orch).toBeTruthy();
  });
  it("has api testing agent wired", () => {
    const orch = new TestingOrchestrator();
    // @ts-ignore verify private presence via any cast
    expect((orch as any).testingAgent).toBeTruthy();
  });
});
