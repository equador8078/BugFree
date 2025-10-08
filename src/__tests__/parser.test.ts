import { SemanticCodeIndexer } from "@/lib/semantic";
import path from "path";

describe("Semantic Code Indexing", () => {
  it("can instantiate indexer", () => {
    const indexer = new SemanticCodeIndexer();
    expect(indexer).toBeTruthy();
  });

  it("can index codebase", async () => {
    const indexer = new SemanticCodeIndexer();
    const projectPath = path.resolve(process.cwd());
    const semanticIndex = await indexer.indexCodebase(projectPath);
    expect(semanticIndex).toBeDefined();
    expect(semanticIndex.files.size).toBeGreaterThan(0);
    expect(semanticIndex.symbols.size).toBeGreaterThan(0);
    console.log("Files indexed:", semanticIndex.files.size);
    console.log("Symbols found:", semanticIndex.symbols.size);
  });
}, 60000);