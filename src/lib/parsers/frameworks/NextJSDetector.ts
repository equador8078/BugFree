import type { RouteDefinition } from "@/lib/types";

export class NextJSDetector {
  detectAPIRoutes(filePath: string): RouteDefinition[] {
    // Next.js App Router uses file-based routing. Infer route from file path.
    const normalized = filePath.replace(/\\/g, "/");
    const appApiIndex = normalized.indexOf("/app/api/");
    const pagesApiIndex = normalized.indexOf("/pages/api/");
    let route = "/api";
    if (appApiIndex >= 0) {
      route += normalized
        .substring(appApiIndex + "/app/api".length)
        .replace(/\/route\.(ts|tsx|js|mjs)$/i, "")
        .replace(/\/index\.(ts|tsx|js|mjs)$/i, "/");
    } else if (pagesApiIndex >= 0) {
      route += normalized
        .substring(pagesApiIndex + "/pages/api".length)
        .replace(/\.(ts|tsx|js|mjs)$/i, "")
        .replace(/\/index$/i, "/");
    }
    // Determine allowed methods from filename if present (e.g., route.get.ts)
    const methodMatch = normalized.match(/\.((get|post|put|delete|patch|head|options))\.(ts|tsx|js|mjs)$/i);
    const methods = methodMatch ? [methodMatch[1].toUpperCase()] : ["ANY"];
    return methods.map((m) => ({ method: m, path: route, filePath }));
  }
}

export default NextJSDetector;


