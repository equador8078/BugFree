import { promises as fs } from "fs";
import path from "path";
import { createHash } from "crypto";
import type { CodeSymbol, CodeFile, SemanticIndex } from "./types";

// Global state for the semantic index
let globalIndex: SemanticIndex = {
  files: new Map(),
  symbols: new Map(),
  embeddings: new Map(),
  dependencyGraph: new Map(),
  reverseDependencies: new Map()
};

let embeddingCache: Map<string, number[]> = new Map();

export async function indexCodebase(projectPath: string): Promise<SemanticIndex> {
  console.log('🔍 Starting semantic codebase indexing...');
  
  // Reset global state
  globalIndex = {
    files: new Map(),
    symbols: new Map(),
    embeddings: new Map(),
    dependencyGraph: new Map(),
    reverseDependencies: new Map()
  };
  embeddingCache = new Map();
  
  const files = await discoverCodeFiles(projectPath);
  console.log(`📁 Found ${files.length} code files`);

  // Phase 1: Parse and extract symbols
  for (const filePath of files) {
    await indexFile(filePath, projectPath);
  }

  // Phase 2: Build dependency graph
  buildDependencyGraph();

  // Phase 3: Generate embeddings (simulated for now)
  await generateEmbeddings();

  console.log('✅ Semantic indexing complete');
  return globalIndex;
}

async function discoverCodeFiles(projectPath: string): Promise<string[]> {
  const files: string[] = [];
  const extensions = ['.ts', '.tsx', '.js', '.jsx', '.json'];
  
  const scanDir = async (dir: string) => {
    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        
        if (entry.isDirectory()) {
          if (!shouldSkipDirectory(entry.name)) {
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

function shouldSkipDirectory(dirName: string): boolean {
  const skipDirs = [
    'node_modules', '.git', '.next', 'dist', 'build', 
    'coverage', '.vscode', '.idea', 'logs'
  ];
  return skipDirs.includes(dirName);
}

async function indexFile(filePath: string, projectPath: string): Promise<void> {
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    const relativePath = path.relative(projectPath, filePath);
    const stats = await fs.stat(filePath);
    
    const codeFile: CodeFile = {
      id: generateFileId(relativePath),
      path: relativePath,
      content,
      ast: parseAST(content, filePath),
      symbols: [],
      imports: [],
      exports: [],
      dependencies: [],
      lastModified: stats.mtime
    };

    // Extract symbols using AST-like parsing
    codeFile.symbols = extractSymbols(content, filePath, relativePath);
    codeFile.imports = extractImports(content);
    codeFile.exports = extractExports(content);
    codeFile.dependencies = extractDependencies(content);

    globalIndex.files.set(codeFile.id, codeFile);
    
    // Add symbols to global index
    for (const symbol of codeFile.symbols) {
      globalIndex.symbols.set(symbol.id, symbol);
    }

  } catch (error) {
    console.warn(`Failed to index file ${filePath}:`, error);
  }
}

function parseAST(content: string, filePath: string): any {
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
      (ast.children as any[]).push({
        type: 'function',
        line: i + 1,
        name: extractFunctionName(line),
        signature: line.trim()
      });
    } else if (line.trim().startsWith('class ')) {
      (ast.children as any[]).push({
        type: 'class',
        line: i + 1,
        name: extractClassName(line),
        signature: line.trim()
      });
    } else if (line.trim().startsWith('interface ') || line.trim().startsWith('type ')) {
      (ast.children as any[]).push({
        type: 'interface',
        line: i + 1,
        name: extractTypeName(line),
        signature: line.trim()
      });
    }
  }

  return ast;
}

function extractSymbols(content: string, filePath: string, relativePath: string): CodeSymbol[] {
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
          id: generateSymbolId(relativePath, match[3], 'function'),
          name: match[3],
          type: 'function',
          filePath: relativePath,
          startLine: i + 1,
          endLine: findSymbolEnd(lines, i),
          signature: trimmedLine,
          documentation: extractDocumentation(lines, i),
          dependencies: extractSymbolDependencies(content, i),
          references: [],
          context: extractContext(lines, i, 5)
        });
      }
    }

    // Class symbols
    if (trimmedLine.match(/^(export\s+)?class\s+(\w+)/)) {
      const match = trimmedLine.match(/^(export\s+)?class\s+(\w+)/);
      if (match) {
        symbols.push({
          id: generateSymbolId(relativePath, match[2], 'class'),
          name: match[2],
          type: 'class',
          filePath: relativePath,
          startLine: i + 1,
          endLine: findSymbolEnd(lines, i),
          signature: trimmedLine,
          documentation: extractDocumentation(lines, i),
          dependencies: extractSymbolDependencies(content, i),
          references: [],
          context: extractContext(lines, i, 5)
        });
      }
    }

    // Route symbols (Express/Next.js)
    if (trimmedLine.match(/(app|router)\.(get|post|put|delete|patch|all)\s*\(/)) {
      const match = trimmedLine.match(/(app|router)\.(get|post|put|delete|patch|all)\s*\(/);
      if (match) {
        symbols.push({
          id: generateSymbolId(relativePath, `${match[2]}_route`, 'route'),
          name: `${match[2].toUpperCase()} Route`,
          type: 'route',
          filePath: relativePath,
          startLine: i + 1,
          endLine: findSymbolEnd(lines, i),
          signature: trimmedLine,
          documentation: extractDocumentation(lines, i),
          dependencies: extractSymbolDependencies(content, i),
          references: [],
          context: extractContext(lines, i, 5)
        });
      }
    }

    // API Route symbols (Next.js)
    if (trimmedLine.match(/export\s+(async\s+)?function\s+(GET|POST|PUT|DELETE|PATCH)/)) {
      const match = trimmedLine.match(/export\s+(async\s+)?function\s+(GET|POST|PUT|DELETE|PATCH)/);
      if (match) {
        symbols.push({
          id: generateSymbolId(relativePath, match[2], 'route'),
          name: `${match[2]} API Route`,
          type: 'route',
          filePath: relativePath,
          startLine: i + 1,
          endLine: findSymbolEnd(lines, i),
          signature: trimmedLine,
          documentation: extractDocumentation(lines, i),
          dependencies: extractSymbolDependencies(content, i),
          references: [],
          context: extractContext(lines, i, 5)
        });
      }
    }
  }

  return symbols;
}

function extractImports(content: string): string[] {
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

function extractExports(content: string): string[] {
  const exports: string[] = [];
  const lines = content.split('\n');

  for (const line of lines) {
    if (line.trim().startsWith('export ')) {
      exports.push(line.trim());
    }
  }

  return exports;
}

function extractDependencies(content: string): string[] {
  const dependencies: string[] = [];
  const importRegex = /import\s+.*?\s+from\s+["'`]([^"'`]+)["'`]/g;
  
  let match;
  while ((match = importRegex.exec(content)) !== null) {
    dependencies.push(match[1]);
  }

  return dependencies;
}

function buildDependencyGraph(): void {
  for (const [fileId, file] of globalIndex.files) {
    globalIndex.dependencyGraph.set(fileId, file.dependencies);
    
    // Build reverse dependencies
    for (const dep of file.dependencies) {
      if (!globalIndex.reverseDependencies.has(dep)) {
        globalIndex.reverseDependencies.set(dep, []);
      }
      globalIndex.reverseDependencies.get(dep)!.push(fileId);
    }
  }
}

async function generateEmbeddings(): Promise<void> {
  // In production, use OpenAI embeddings or similar
  // For now, create simple hash-based embeddings
  for (const [symbolId, symbol] of globalIndex.symbols) {
    const text = `${symbol.name} ${symbol.signature} ${symbol.context}`;
    const embedding = createSimpleEmbedding(text);
    symbol.embedding = embedding;
    globalIndex.embeddings.set(symbolId, embedding);
  }

  for (const [fileId, file] of globalIndex.files) {
    const text = `${file.path} ${file.content.substring(0, 1000)}`;
    const embedding = createSimpleEmbedding(text);
    file.embedding = embedding;
    globalIndex.embeddings.set(fileId, embedding);
  }
}

function createSimpleEmbedding(text: string): number[] {
  // Simple hash-based embedding (replace with real embeddings in production)
  const hash = createHash('md5').update(text).digest('hex');
  const embedding = new Array(384); // Standard embedding size
  
  for (let i = 0; i < 384; i++) {
    const charCode = hash.charCodeAt(i % hash.length);
    embedding[i] = (charCode - 128) / 128; // Normalize to [-1, 1]
  }
  
  return embedding;
}

// Utility functions
function generateFileId(relativePath: string): string {
  return createHash('md5').update(relativePath).digest('hex').substring(0, 8);
}

function generateSymbolId(filePath: string, name: string, type: string): string {
  return createHash('md5').update(`${filePath}:${name}:${type}`).digest('hex').substring(0, 12);
}

function extractFunctionName(line: string): string {
  const match = line.match(/function\s+(\w+)/);
  return match ? match[1] : 'anonymous';
}

function extractClassName(line: string): string {
  const match = line.match(/class\s+(\w+)/);
  return match ? match[1] : 'anonymous';
}

function extractTypeName(line: string): string {
  const match = line.match(/(?:interface|type)\s+(\w+)/);
  return match ? match[1] : 'anonymous';
}

function findSymbolEnd(lines: string[], startLine: number): number {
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

function extractDocumentation(lines: string[], lineIndex: number): string {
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

function extractSymbolDependencies(content: string, lineIndex: number): string[] {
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

function extractContext(lines: string[], lineIndex: number, contextLines: number): string {
  const start = Math.max(0, lineIndex - contextLines);
  const end = Math.min(lines.length, lineIndex + contextLines + 1);
  return lines.slice(start, end).join('\n');
}

// Public API functions
export function getIndex(): SemanticIndex {
  return globalIndex;
}

export function findSymbols(query: string, type?: string): CodeSymbol[] {
  const results: CodeSymbol[] = [];
  const queryLower = query.toLowerCase();
  
  for (const symbol of globalIndex.symbols.values()) {
    if (type && symbol.type !== type) continue;
    
    if (symbol.name.toLowerCase().includes(queryLower) ||
        symbol.signature?.toLowerCase().includes(queryLower) ||
        symbol.context.toLowerCase().includes(queryLower)) {
      results.push(symbol);
    }
  }
  
  return results.sort((a, b) => a.name.localeCompare(b.name));
}

export function findRelatedSymbols(symbolId: string): CodeSymbol[] {
  const symbol = globalIndex.symbols.get(symbolId);
  if (!symbol) return [];
  
  const related: CodeSymbol[] = [];
  
  // Find symbols that reference this one
  for (const otherSymbol of globalIndex.symbols.values()) {
    if (otherSymbol.dependencies.includes(symbol.name)) {
      related.push(otherSymbol);
    }
  }
  
  return related;
}

export function getFileContext(fileId: string): CodeFile | undefined {
  return globalIndex.files.get(fileId);
}

// Legacy class wrapper for backward compatibility
export class SemanticCodeIndexer {
  async indexCodebase(projectPath: string): Promise<SemanticIndex> {
    return indexCodebase(projectPath);
  }

  getIndex(): SemanticIndex {
    return getIndex();
  }

  findSymbols(query: string, type?: string): CodeSymbol[] {
    return findSymbols(query, type);
  }

  findRelatedSymbols(symbolId: string): CodeSymbol[] {
    return findRelatedSymbols(symbolId);
  }

  getFileContext(fileId: string): CodeFile | undefined {
    return getFileContext(fileId);
  }
}

export default SemanticCodeIndexer;
