import { BaseSymbolExtractor } from "./base-extractor";
import type { CodeSymbol } from "../types";
import { 
  generateSymbolId, 
  safeExtractSignature, 
  extractJSDoc, 
  extractContext, 
  extractNodeName,
  mapNodeTypeToSymbolType 
} from "../utils";

export class GenericExtractor extends BaseSymbolExtractor {
  extractSymbols(content: string, filePath: string, relativePath: string, tree: any, lines: string[]): CodeSymbol[] {
    const symbols: CodeSymbol[] = [];
    
    this.walkTree(tree.rootNode, (node) => {
      // Generic patterns for common symbol types
      const symbolTypes = ['function', 'class', 'method', 'variable', 'interface', 'type', 'struct', 'enum'];
      
      if (symbolTypes.some(type => node.type.includes(type))) {
        const name = extractNodeName(node) || 'anonymous';
        const symbol: CodeSymbol = {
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
        symbols.push(symbol);
      }
    });
    
    return symbols;
  }

  extractImports(tree: any): string[] {
    const imports: string[] = [];
    // Generic import extraction - can be overridden by specific language extractors
    return imports;
  }

  extractExports(tree: any): string[] {
    const exports: string[] = [];
    // Generic export extraction - can be overridden by specific language extractors
    return exports;
  }

  extractDependencies(tree: any): string[] {
    const dependencies: string[] = [];
    // Generic dependency extraction - can be overridden by specific language extractors
    return dependencies;
  }
}
