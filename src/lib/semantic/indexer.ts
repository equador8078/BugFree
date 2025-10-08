import { promises as fs } from "fs";
import path from "path";
import { createHash } from "crypto";
import type { CodeSymbol, CodeFile, SemanticIndex } from "./types";

export class SemanticCodeIndexer {
  private index: SemanticIndex;
  private embeddingCache: Map<string, number[]>;

  constructor() {
    this.index = {
      files: new Map(),
      symbols: new Map(),
      embeddings: new Map(),
      dependencyGraph: new Map(),
      reverseDependencies: new Map()
    };
    this.embeddingCache = new Map();
  }

  async indexCodebase(projectPath: string): Promise<SemanticIndex> {
    console.log('🔍 Starting semantic codebase indexing...');
    
    const files = await this.discoverCodeFiles(projectPath);
    console.log(`📁 Found ${files.length} code files`);

    // Phase 1: Parse and extract symbols
    for (const filePath of files) {
      await this.indexFile(filePath, projectPath);
    }

    // Phase 2: Build dependency graph
    this.buildDependencyGraph();

    // Phase 3: Generate embeddings (simulated for now)
    await this.generateEmbeddings();

    console.log('✅ Semantic indexing complete');
    return this.index;
  }

  private async discoverCodeFiles(projectPath: string): Promise<string[]> {
    const files: string[] = [];
    const extensions = ['.ts', '.tsx', '.js', '.jsx', '.json'];
    
    const scanDir = async (dir: string) => {
      try {
        const entries = await fs.readdir(dir, { withFileTypes: true });
        
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name);
          
          if (entry.isDirectory()) {
            if (!this.shouldSkipDirectory(entry.name)) {
              await scanDir(fullPath);
            }
          } else if (entry.isFile()) {
            const ext = path.extname(entry.name);
            if (extensions.includes(ext)) {
              files.push(fullPath);
            }
          }
        }
      } catch (error) {
        // Skip directories that can't be read
      }
    };

    await scanDir(projectPath);
    return files;
  }

  private shouldSkipDirectory(dirName: string): boolean {
    const skipDirs = [
      'node_modules', '.git', '.next', 'dist', 'build', 
      'coverage', '.vscode', '.idea', 'logs'
    ];
    return skipDirs.includes(dirName);
  }

  private async indexFile(filePath: string, projectPath: string): Promise<void> {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const relativePath = path.relative(projectPath, filePath);
      const stats = await fs.stat(filePath);
      
      const codeFile: CodeFile = {
        id: this.generateFileId(relativePath),
        path: relativePath,
        content,
        ast: this.parseAST(content, filePath),
        symbols: [],
        imports: [],
        exports: [],
        dependencies: [],
        lastModified: stats.mtime
      };

      // Extract symbols using AST-like parsing
      codeFile.symbols = this.extractSymbols(content, filePath, relativePath);
      codeFile.imports = this.extractImports(content);
      codeFile.exports = this.extractExports(content);
      codeFile.dependencies = this.extractDependencies(content);

      this.index.files.set(codeFile.id, codeFile);
      
      // Add symbols to global index
      for (const symbol of codeFile.symbols) {
        this.index.symbols.set(symbol.id, symbol);
      }

    } catch (error) {
      console.warn(`Failed to index file ${filePath}:`, error);
    }
  }

  private parseAST(content: string, filePath: string): any {
    // Simplified AST parsing - in production, use TypeScript compiler API
    const lines = content.split('\n');
    const ast = {
      type: 'file',
      path: filePath,
      children: []
    };

    // Extract basic structure
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      if (line.trim().startsWith('function ') || line.trim().startsWith('async function ')) {
        ast.children.push({
          type: 'function',
          line: i + 1,
          name: this.extractFunctionName(line),
          signature: line.trim()
        });
      } else if (line.trim().startsWith('class ')) {
        ast.children.push({
          type: 'class',
          line: i + 1,
          name: this.extractClassName(line),
          signature: line.trim()
        });
      } else if (line.trim().startsWith('interface ') || line.trim().startsWith('type ')) {
        ast.children.push({
          type: 'interface',
          line: i + 1,
          name: this.extractTypeName(line),
          signature: line.trim()
        });
      }
    }

    return ast;
  }

  private extractSymbols(content: string, filePath: string, relativePath: string): CodeSymbol[] {
    const symbols: CodeSymbol[] = [];
    const lines = content.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmedLine = line.trim();

      // Function symbols
      if (trimmedLine.match(/^(export\s+)?(async\s+)?function\s+(\w+)/)) {
        const match = trimmedLine.match(/^(export\s+)?(async\s+)?function\s+(\w+)/);
        if (match) {
          symbols.push({
            id: this.generateSymbolId(relativePath, match[3], 'function'),
            name: match[3],
            type: 'function',
            filePath: relativePath,
            startLine: i + 1,
            endLine: this.findSymbolEnd(lines, i),
            signature: trimmedLine,
            documentation: this.extractDocumentation(lines, i),
            dependencies: this.extractSymbolDependencies(content, i),
            references: [],
            context: this.extractContext(lines, i, 5)
          });
        }
      }

      // Class symbols
      if (trimmedLine.match(/^(export\s+)?class\s+(\w+)/)) {
        const match = trimmedLine.match(/^(export\s+)?class\s+(\w+)/);
        if (match) {
          symbols.push({
            id: this.generateSymbolId(relativePath, match[2], 'class'),
            name: match[2],
            type: 'class',
            filePath: relativePath,
            startLine: i + 1,
            endLine: this.findSymbolEnd(lines, i),
            signature: trimmedLine,
            documentation: this.extractDocumentation(lines, i),
            dependencies: this.extractSymbolDependencies(content, i),
            references: [],
            context: this.extractContext(lines, i, 5)
          });
        }
      }

      // Route symbols (Express/Next.js)
      if (trimmedLine.match(/(app|router)\.(get|post|put|delete|patch|all)\s*\(/)) {
        const match = trimmedLine.match(/(app|router)\.(get|post|put|delete|patch|all)\s*\(/);
        if (match) {
          symbols.push({
            id: this.generateSymbolId(relativePath, `${match[2]}_route`, 'route'),
            name: `${match[2].toUpperCase()} Route`,
            type: 'route',
            filePath: relativePath,
            startLine: i + 1,
            endLine: this.findSymbolEnd(lines, i),
            signature: trimmedLine,
            documentation: this.extractDocumentation(lines, i),
            dependencies: this.extractSymbolDependencies(content, i),
            references: [],
            context: this.extractContext(lines, i, 5)
          });
        }
      }

      // API Route symbols (Next.js)
      if (trimmedLine.match(/export\s+(async\s+)?function\s+(GET|POST|PUT|DELETE|PATCH)/)) {
        const match = trimmedLine.match(/export\s+(async\s+)?function\s+(GET|POST|PUT|DELETE|PATCH)/);
        if (match) {
          symbols.push({
            id: this.generateSymbolId(relativePath, match[2], 'route'),
            name: `${match[2]} API Route`,
            type: 'route',
            filePath: relativePath,
            startLine: i + 1,
            endLine: this.findSymbolEnd(lines, i),
            signature: trimmedLine,
            documentation: this.extractDocumentation(lines, i),
            dependencies: this.extractSymbolDependencies(content, i),
            references: [],
            context: this.extractContext(lines, i, 5)
          });
        }
      }
    }

    return symbols;
  }

  private extractImports(content: string): string[] {
    const imports: string[] = [];
    const lines = content.split('\n');

    for (const line of lines) {
      if (line.trim().startsWith('import ')) {
        const match = line.match(/import\s+.*?\s+from\s+["'`]([^"'`]+)["'`]/);
        if (match) {
          imports.push(match[1]);
        }
      }
    }

    return imports;
  }

  private extractExports(content: string): string[] {
    const exports: string[] = [];
    const lines = content.split('\n');

    for (const line of lines) {
      if (line.trim().startsWith('export ')) {
        exports.push(line.trim());
      }
    }

    return exports;
  }

  private extractDependencies(content: string): string[] {
    const dependencies: string[] = [];
    const importRegex = /import\s+.*?\s+from\s+["'`]([^"'`]+)["'`]/g;
    
    let match;
    while ((match = importRegex.exec(content)) !== null) {
      dependencies.push(match[1]);
    }

    return dependencies;
  }

  private buildDependencyGraph(): void {
    for (const [fileId, file] of this.index.files) {
      this.index.dependencyGraph.set(fileId, file.dependencies);
      
      // Build reverse dependencies
      for (const dep of file.dependencies) {
        if (!this.index.reverseDependencies.has(dep)) {
          this.index.reverseDependencies.set(dep, []);
        }
        this.index.reverseDependencies.get(dep)!.push(fileId);
      }
    }
  }

  private async generateEmbeddings(): Promise<void> {
    // In production, use OpenAI embeddings or similar
    // For now, create simple hash-based embeddings
    for (const [symbolId, symbol] of this.index.symbols) {
      const text = `${symbol.name} ${symbol.signature} ${symbol.context}`;
      const embedding = this.createSimpleEmbedding(text);
      symbol.embedding = embedding;
      this.index.embeddings.set(symbolId, embedding);
    }

    for (const [fileId, file] of this.index.files) {
      const text = `${file.path} ${file.content.substring(0, 1000)}`;
      const embedding = this.createSimpleEmbedding(text);
      file.embedding = embedding;
      this.index.embeddings.set(fileId, embedding);
    }
  }

  private createSimpleEmbedding(text: string): number[] {
    // Simple hash-based embedding (replace with real embeddings in production)
    const hash = createHash('md5').update(text).digest('hex');
    const embedding = new Array(384); // Standard embedding size
    
    for (let i = 0; i < 384; i++) {
      const charCode = hash.charCodeAt(i % hash.length);
      embedding[i] = (charCode - 128) / 128; // Normalize to [-1, 1]
    }
    
    return embedding;
  }

  // Utility methods
  private generateFileId(relativePath: string): string {
    return createHash('md5').update(relativePath).digest('hex').substring(0, 8);
  }

  private generateSymbolId(filePath: string, name: string, type: string): string {
    return createHash('md5').update(`${filePath}:${name}:${type}`).digest('hex').substring(0, 12);
  }

  private extractFunctionName(line: string): string {
    const match = line.match(/function\s+(\w+)/);
    return match ? match[1] : 'anonymous';
  }

  private extractClassName(line: string): string {
    const match = line.match(/class\s+(\w+)/);
    return match ? match[1] : 'anonymous';
  }

  private extractTypeName(line: string): string {
    const match = line.match(/(?:interface|type)\s+(\w+)/);
    return match ? match[1] : 'anonymous';
  }

  private findSymbolEnd(lines: string[], startLine: number): number {
    let braceCount = 0;
    let inSymbol = false;
    
    for (let i = startLine; i < lines.length; i++) {
      const line = lines[i];
      
      for (const char of line) {
        if (char === '{') {
          braceCount++;
          inSymbol = true;
        } else if (char === '}') {
          braceCount--;
          if (inSymbol && braceCount === 0) {
            return i + 1;
          }
        }
      }
    }
    
    return startLine + 10; // Fallback
  }

  private extractDocumentation(lines: string[], lineIndex: number): string {
    const docs: string[] = [];
    
    // Look for JSDoc comments above the symbol
    for (let i = lineIndex - 1; i >= 0; i--) {
      const line = lines[i].trim();
      if (line.startsWith('*') || line.startsWith('/**') || line.startsWith('*/')) {
        docs.unshift(line);
      } else if (line === '' || line.startsWith('//')) {
        if (line.startsWith('//')) {
          docs.unshift(line);
        }
      } else {
        break;
      }
    }
    
    return docs.join('\n');
  }

  private extractSymbolDependencies(content: string, lineIndex: number): string[] {
    const dependencies: string[] = [];
    const lines = content.split('\n');
    
    // Look for imports and function calls in the symbol's scope
    for (let i = Math.max(0, lineIndex - 10); i < Math.min(lines.length, lineIndex + 20); i++) {
      const line = lines[i];
      
      // Extract function calls
      const functionCalls = line.match(/(\w+)\s*\(/g);
      if (functionCalls) {
        for (const call of functionCalls) {
          const funcName = call.replace(/\s*\(/, '');
          if (funcName && !dependencies.includes(funcName)) {
            dependencies.push(funcName);
          }
        }
      }
    }
    
    return dependencies;
  }

  private extractContext(lines: string[], lineIndex: number, contextLines: number): string {
    const start = Math.max(0, lineIndex - contextLines);
    const end = Math.min(lines.length, lineIndex + contextLines + 1);
    return lines.slice(start, end).join('\n');
  }

  // Public API methods
  getIndex(): SemanticIndex {
    return this.index;
  }

  findSymbols(query: string, type?: string): CodeSymbol[] {
    const results: CodeSymbol[] = [];
    const queryLower = query.toLowerCase();
    
    for (const symbol of this.index.symbols.values()) {
      if (type && symbol.type !== type) continue;
      
      if (symbol.name.toLowerCase().includes(queryLower) ||
          symbol.signature?.toLowerCase().includes(queryLower) ||
          symbol.context.toLowerCase().includes(queryLower)) {
        results.push(symbol);
      }
    }
    
    return results.sort((a, b) => a.name.localeCompare(b.name));
  }

  findRelatedSymbols(symbolId: string): CodeSymbol[] {
    const symbol = this.index.symbols.get(symbolId);
    if (!symbol) return [];
    
    const related: CodeSymbol[] = [];
    
    // Find symbols that reference this one
    for (const otherSymbol of this.index.symbols.values()) {
      if (otherSymbol.dependencies.includes(symbol.name)) {
        related.push(otherSymbol);
      }
    }
    
    return related;
  }

  getFileContext(fileId: string): CodeFile | undefined {
    return this.index.files.get(fileId);
  }
}

export default SemanticCodeIndexer;
