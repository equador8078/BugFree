import { indexCodebase } from "@/lib/semantic";
import path from "path";

describe("Semantic Code Indexing", () => {
  it("can index codebase", async () => {
    const projectPath = path.resolve(process.cwd());
    const semanticIndex = await indexCodebase(projectPath);
    expect(semanticIndex).toBeDefined();
    expect(semanticIndex.files.size).toBeGreaterThan(0);
    expect(semanticIndex.symbols.size).toBeGreaterThan(0);
    console.log("Files indexed:", semanticIndex.files.size);
    console.log("Symbols found:", semanticIndex.symbols.size);
  }, 120000); // 2 minute timeout
});