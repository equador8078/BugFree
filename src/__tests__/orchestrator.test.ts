import { executeFullAnalysisPipeline, searchCode } from "@/lib/orchestrator";
import path from "path";

describe("Testing Orchestrator", () => {
  it("can execute full analysis pipeline", async () => {
    const projectPath = path.resolve(process.cwd());
    const result = await executeFullAnalysisPipeline({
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
    const result = await executeFullAnalysisPipeline({
      projectPath,
      baseUrl: "http://localhost:3000"
    });

    // Now test semantic search
    const searchResults = await searchCode("API testing", "testing", result.llmContext.semanticContext);
    expect(searchResults).toBeDefined();
    expect(searchResults.summary).toBeDefined();
    
    console.log("Search results:", searchResults.summary);
  }, 120000);
});
