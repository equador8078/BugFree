import { indexCodebase, getIndex, findSymbols, retrieveContext, getDebuggingContext, getImplementationContext } from "@/lib/semantic";
import path from "path";

describe("Semantic Code Indexing", () => {
  let semanticIndex: any;

  beforeAll(async () => {
    const projectPath = path.resolve(process.cwd());
    semanticIndex = await indexCodebase(projectPath);
  }, 120000); // 2 minute timeout

  it("should index codebase and find symbols", async () => {
    const index = getIndex();
    
    expect(index.files.size).toBeGreaterThan(0);
    expect(index.symbols.size).toBeGreaterThan(0);
    
    console.log(`📊 Indexed ${index.files.size} files and ${index.symbols.size} symbols`);
  });

  it("should find symbols by name", () => {
    const functions = findSymbols("function", "function");
    const classes = findSymbols("class", "class");
    const routes = findSymbols("route", "route");
    
    expect(functions.length).toBeGreaterThan(0);
    expect(classes.length).toBeGreaterThan(0);
    
    console.log(`🔍 Found ${functions.length} functions, ${classes.length} classes, ${routes.length} routes`);
  });

  it("should perform semantic search", async () => {
    const results = await retrieveContext({
      query: "API testing",
      contextType: "testing",
      maxResults: 5
    }, semanticIndex);
    
    expect(results.primaryContext.length).toBeGreaterThan(0);
    expect(results.summary.totalResults).toBeGreaterThan(0);
    
    console.log(`🎯 Semantic search found ${results.summary.totalResults} results`);
    console.log(`📈 Coverage: ${(results.summary.coverage * 100).toFixed(1)}%`);
    console.log(`🎯 Confidence: ${(results.summary.confidence * 100).toFixed(1)}%`);
  });

  it("should find debugging context", async () => {
    const debugContext = await getDebuggingContext("error handling", semanticIndex);
    
    expect(Array.isArray(debugContext)).toBe(true);
    
    console.log(`🐛 Found ${debugContext.length} debugging contexts`);
  });

  it("should find implementation context", async () => {
    const implContext = await getImplementationContext("TestingOrchestrator", semanticIndex);
    
    expect(Array.isArray(implContext)).toBe(true);
    
    console.log(`⚙️ Found ${implContext.length} implementation contexts`);
  });
});
