import { BaseSymbolExtractor } from "./base-extractor";
import type { CodeSymbol } from "../types";

export class PythonExtractor extends BaseSymbolExtractor {
  extractSymbols(content: string, filePath: string, relativePath: string, tree: any, lines: string[]): CodeSymbol[] {
    const symbols: CodeSymbol[] = [];
    
    this.walkTree(tree.rootNode, (node) => {
      if (node.type === 'function_definition') {
        const name = node.childForFieldName('name')?.text || 'anonymous';
        const symbol: CodeSymbol = {
          id: this.generateSymbolId(relativePath, name),
          name,
          type: 'function',
          filePath: relativePath,
          startLine: node.startPosition.row + 1,
          endLine: node.endPosition.row + 1,
          signature: this.safeExtractSignature(content, node),
          documentation: this.extractJSDoc(lines, node.startPosition.row + 1),
          context: this.extractContext(lines, node.startPosition.row, 5),
          dependencies: [],
          references: []
        };
        symbols.push(symbol);
      } else if (node.type === 'class_definition') {
        const name = node.childForFieldName('name')?.text || 'anonymous';
        const symbol: CodeSymbol = {
          id: this.generateSymbolId(relativePath, name),
          name,
          type: 'class',
          filePath: relativePath,
          startLine: node.startPosition.row + 1,
          endLine: node.endPosition.row + 1,
          signature: this.safeExtractSignature(content, node),
          documentation: this.extractJSDoc(lines, node.startPosition.row + 1),
          context: this.extractContext(lines, node.startPosition.row, 5),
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
    // Implementation for Python imports
    return imports;
  }

  extractExports(tree: any): string[] {
    const exports: string[] = [];
    // Implementation for Python exports
    return exports;
  }

  extractDependencies(tree: any): string[] {
    const dependencies: string[] = [];
    // Implementation for Python dependencies
    return dependencies;
  }

  private generateSymbolId(filePath: string, symbolName: string): string {
    return require('crypto').createHash('md5').update(`${filePath}:${symbolName}`).digest('hex').substring(0, 12);
  }

  private safeExtractSignature(content: string, node: any): string {
    if (node?.start != null && node?.end != null && node.start < node.end) {
      return content.slice(node.start, node.end);
    }
    return "";
  }

  private extractJSDoc(lines: string[], lineNumber: number): string {
    const docLines: string[] = [];
    let currentLine = lineNumber - 2;
    
    while (currentLine >= 0) {
      const line = lines[currentLine].trim();
      if (line.startsWith('/**') || line.startsWith('*')) {
        docLines.unshift(line);
      } else if (line.startsWith('//')) {
        docLines.unshift(line);
      } else {
        break;
      }
      currentLine--;
    }
    
    return docLines.join('\n');
  }

  private extractContext(lines: string[], lineIndex: number, contextLines: number): string {
    const start = Math.max(0, lineIndex - contextLines);
    const end = Math.min(lines.length, lineIndex + contextLines + 1);
    return lines.slice(start, end).join('\n');
  }
}
