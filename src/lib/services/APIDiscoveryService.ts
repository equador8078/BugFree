import { promises as fs } from "fs";
import EnhancedCodeParser from "@/lib/parsers/CodeParser";
import { ExpressDetector } from "@/lib/parsers/frameworks/ExpressDetector";
import { NextJSDetector } from "@/lib/parsers/frameworks/NextJSDetector";
import type { APIEndpoint, APIRoute, ProjectStructure } from "@/lib/types";

export class APIDiscoveryService {
  private codeParser = new EnhancedCodeParser();
  private express = new ExpressDetector();
  private next = new NextJSDetector();

  async discoverAllEndpoints(projectPath: string): Promise<APIEndpoint[]> {
    const structure: ProjectStructure = await this.codeParser.parseProjectStructure(projectPath);
    const endpoints: APIEndpoint[] = [];
    for (const route of structure.routeFiles) {
      const file = route.absolutePath;
      const code = await fs.readFile(file, "utf8");
      let routes: APIRoute[] = [];
      if (structure.framework === "express") {
        routes = this.express.detectAppRoutes(code, file);
      } else if (structure.framework === "nextjs") {
        routes = this.next.detectAPIRoutes(file);
      }
      for (const r of routes) {
        endpoints.push({ ...r });
      }
    }
    return endpoints;
  }
}

export default APIDiscoveryService;