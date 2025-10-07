import type { RouteDefinition } from "@/lib/types";

export class ExpressDetector {
  detectAppRoutes(code: string, filePath: string): RouteDefinition[] {
    const routes: RouteDefinition[] = [];
    // Direct method calls: app.get('/x'), router.post('/y'), including .all/.head/.options
    const directRegex = /(app|router)\.(get|post|put|patch|delete|all|head|options)\s*\(\s*(["'`])([^"'`]+)\3/gi;
    let match;
    while ((match = directRegex.exec(code)) !== null) {
      routes.push({ method: match[2].toUpperCase(), path: match[4], filePath });
    }

    // Chained route definitions: app.route('/x').get().post()
    const chainRegex = /(app|router)\.route\s*\(\s*(["'`])([^"'`]+)\2\s*\)\s*((?:\.(get|post|put|patch|delete|head|options|all)\s*\(\s*\)\s*)+)/gi;
    let chainMatch;
    while ((chainMatch = chainRegex.exec(code)) !== null) {
      const pathStr = chainMatch[3];
      const methods = Array.from(chainMatch[4].matchAll(/\.(get|post|put|patch|delete|head|options|all)\s*\(/gi)).map((m) => m[1].toUpperCase());
      for (const m of methods) routes.push({ method: m, path: pathStr, filePath });
    }
    return routes;
  }
}

export default ExpressDetector;


