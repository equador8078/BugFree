import type { CodeSymbol } from "../types";
import { 
  generateSymbolId, 
  safeExtractSignature, 
  extractJSDoc, 
  extractContext, 
  extractNodeName,
  mapNodeTypeToSymbolType 
} from "../utils";

export abstract class BaseSymbolExtractor {
  protected extractSymbolFromNode(
    node: any, 
    content: string, 
    filePath: string, 
    relativePath: string, 
    lines: string[]
  ): CodeSymbol | null {
    const name = extractNodeName(node) || 'anonymous';
    
    return {
      id: generateSymbolId(relativePath, name),
      name,
      type: mapNodeTypeToSymbolType(node.type),
      filePath: relativePath,
      startLine: node.startPosition.row + 1,
      endLine: node.endPosition.row + 1,
      signature: safeExtractSignature(content, node),
      documentation: extractJSDoc(lines, node.startPosition.row + 1),
      context: extractContext(lines, node.startPosition.row, 5),
      dependencies: [],
      references: []
    };
  }

  protected walkTree(node: any, callback: (node: any) => void): void {
    callback(node);
    
    // Ensure children is an array before iterating
    if (node.children && Array.isArray(node.children)) {
      for (const child of node.children) {
        this.walkTree(child, callback);
      }
    }
  }

  abstract extractSymbols(content: string, filePath: string, relativePath: string, tree: any, lines: string[]): CodeSymbol[];
  abstract extractImports(tree: any): string[];
  abstract extractExports(tree: any): string[];
  abstract extractDependencies(tree: any): string[];
}
