import { TestingOrchestrator } from "@/lib/orchestrator";
import path from "path";

describe("Testing Orchestrator", () => {
  let orchestrator: TestingOrchestrator;

  beforeAll(() => {
    orchestrator = new TestingOrchestrator();
  });

  it("can instantiate orchestrator", () => {
    expect(orchestrator).toBeDefined();
  });

  it("can execute full analysis pipeline", async () => {
    const projectPath = path.resolve(process.cwd());
    const result = await orchestrator.executeFullAnalysisPipeline({
      projectPath,
      baseUrl: "http://localhost:3000",
      concurrency: 2
    });

    expect(result).toBeDefined();
    expect(result.analysis).toBeDefined();
    expect(result.llmContext).toBeDefined();
    expect(result.generatedAt).toBeDefined();

    console.log("Analysis summary:", result.analysis.summary);
    console.log("LLM context overview:", result.llmContext.projectOverview);
  }, 120000); // 2 minute timeout for full pipeline

  it("can search code semantically", async () => {
    // First run the pipeline to initialize the semantic index
    const projectPath = path.resolve(process.cwd());
    await orchestrator.executeFullAnalysisPipeline({
      projectPath,
      baseUrl: "http://localhost:3000"
    });

    // Now test semantic search
    const searchResults = await orchestrator.searchCode("API testing", "testing");
    expect(searchResults).toBeDefined();
    expect(searchResults.summary).toBeDefined();
    
    console.log("Search results:", searchResults.summary);
  }, 120000);
});
