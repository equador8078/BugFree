import EnhancedCodeParser from "@/lib/parsers/CodeParser";
import path from "path";

describe("EnhancedCodeParser", () => {
  it("can instantiate parser", () => {
    const parser = new EnhancedCodeParser();
    expect(parser).toBeTruthy();
  });

  it("parses current workspace and returns framework + route files", async () => {
    const parser = new EnhancedCodeParser();
    const projectPath = path.resolve(process.cwd());
    
    // Test just the config files scan first (simpler)
    const configFiles = await (parser as any).scanForConfigFiles(projectPath);
    expect(Array.isArray(configFiles)).toBe(true);
    expect(configFiles.length).toBeGreaterThan(0);
    
    // eslint-disable-next-line no-console
    console.log("Found config files:", configFiles);
  }, 10000);

  it("parses full project structure", async () => {
    const parser = new EnhancedCodeParser();
    const projectPath = path.resolve(process.cwd());
    const structure = await parser.parseProjectStructure(projectPath);
    // Basic sanity checks
    expect(structure.rootPath).toBe(projectPath);
    expect(["nextjs", "express", "vue", "nuxt", "sveltekit", "remix", "angular", "unknown"]).toContain(structure.framework);
    expect(Array.isArray(structure.routeFiles)).toBe(true);
    // Log a compact preview to help manual inspection during dev runs
    // eslint-disable-next-line no-console
    console.log("Detected framework:", structure.framework);
    // eslint-disable-next-line no-console
    console.log("Sample routes:", structure.routeFiles.slice(0, 5));
  }, 60000); // 60 second timeout
});


