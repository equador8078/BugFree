import { promises as fs } from "fs";
import type { APIEndpoint } from "./types";
import type { SemanticIndex, CodeSymbol } from "../semantic/types";

export class APIDiscoveryService {
  async discoverAllEndpoints(semanticIndex: SemanticIndex): Promise<APIEndpoint[]> {
    const endpoints: APIEndpoint[] = [];
    
    // Find all route symbols from the semantic index
    const routeSymbols = Array.from(semanticIndex.symbols.values())
      .filter(symbol => symbol.type === 'route');
    
    for (const symbol of routeSymbols) {
      const endpoint = await this.extractEndpointFromSymbol(symbol, semanticIndex);
      if (endpoint) {
        endpoints.push(endpoint);
      }
    }
    
    return endpoints;
  }

  private async extractEndpointFromSymbol(symbol: CodeSymbol, semanticIndex: SemanticIndex): Promise<APIEndpoint | null> {
    try {
      const file = semanticIndex.files.get(symbol.id.split(':')[0]);
      if (!file) return null;

      const content = file.content;
      const lines = content.split('\n');
      
      // Extract method and path from the symbol's signature
      const method = this.extractHttpMethod(symbol.signature || '');
      const path = this.extractPath(symbol.signature || '', symbol.filePath);
      
      if (!method || !path) return null;

      return {
        method,
        path,
        filePath: symbol.filePath,
        handlerName: symbol.name,
        middlewares: this.extractMiddlewares(lines, symbol.startLine),
        params: this.extractParams(path),
        query: this.extractQueryParams(content, symbol.startLine),
        requestSchema: this.extractRequestSchema(content, symbol.startLine)
      };
    } catch (error) {
      console.warn(`Failed to extract endpoint from symbol ${symbol.id}:`, error);
      return null;
    }
  }

  private extractHttpMethod(signature: string): string | null {
    const methodMatch = signature.match(/(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS)/i);
    if (methodMatch) {
      return methodMatch[1].toUpperCase();
    }
    
    // Check for Express-style method calls
    const expressMatch = signature.match(/\.(get|post|put|delete|patch|head|options)\s*\(/i);
    if (expressMatch) {
      return expressMatch[1].toUpperCase();
    }
    
    return null;
  }

  private extractPath(signature: string, filePath: string): string | null {
    // Extract path from Express-style route definitions
    const pathMatch = signature.match(/["'`]([^"'`]+)["'`]/);
    if (pathMatch) {
      return pathMatch[1];
    }
    
    // Extract path from Next.js file-based routing
    if (filePath.includes('/api/')) {
      const apiPath = filePath
        .replace(/.*\/api/, '/api')
        .replace(/\/route\.(ts|tsx|js|jsx)$/, '')
        .replace(/\/index\.(ts|tsx|js|jsx)$/, '')
        .replace(/\\/g, '/');
      return apiPath;
    }
    
    return null;
  }

  private extractMiddlewares(lines: string[], startLine: number): string[] {
    const middlewares: string[] = [];
    
    // Look for middleware patterns before the route
    for (let i = Math.max(0, startLine - 10); i < startLine; i++) {
      const line = lines[i];
      if (line.includes('middleware') || line.includes('auth') || line.includes('cors')) {
        middlewares.push(line.trim());
      }
    }
    
    return middlewares;
  }

  private extractParams(path: string): Record<string, string> {
    const params: Record<string, string> = {};
    
    // Extract dynamic route parameters
    const paramMatches = path.matchAll(/:(\w+)/g);
    for (const match of paramMatches) {
      params[match[1]] = 'string';
    }
    
    // Extract Next.js dynamic segments
    const nextParamMatches = path.matchAll(/\[([^\]]+)\]/g);
    for (const match of nextParamMatches) {
      params[match[1]] = 'string';
    }
    
    return params;
  }

  private extractQueryParams(content: string, startLine: number): Record<string, string> {
    const query: Record<string, string> = {};
    const lines = content.split('\n');
    
    // Look for query parameter usage in the function
    for (let i = startLine; i < Math.min(lines.length, startLine + 20); i++) {
      const line = lines[i];
      
      // Look for req.query usage
      const queryMatches = line.matchAll(/req\.query\.(\w+)/g);
      for (const match of queryMatches) {
        query[match[1]] = 'string';
      }
      
      // Look for searchParams usage (Next.js)
      const searchMatches = line.matchAll(/searchParams\.get\(["'`](\w+)["'`]\)/g);
      for (const match of searchMatches) {
        query[match[1]] = 'string';
      }
    }
    
    return query;
  }

  private extractRequestSchema(content: string, startLine: number): any {
    const lines = content.split('\n');
    
    // Look for request body validation or schema definitions
    for (let i = startLine; i < Math.min(lines.length, startLine + 20); i++) {
      const line = lines[i];
      
      // Look for Zod schemas
      if (line.includes('z.object') || line.includes('zod')) {
        return { type: 'zod', line: i + 1 };
      }
      
      // Look for Joi schemas
      if (line.includes('Joi.object') || line.includes('joi')) {
        return { type: 'joi', line: i + 1 };
      }
      
      // Look for Yup schemas
      if (line.includes('yup.object') || line.includes('yup')) {
        return { type: 'yup', line: i + 1 };
      }
    }
    
    return null;
  }
}

export default APIDiscoveryService;
