import { promises as fs } from "fs";
import path from "path";
import type { CodeSymbol, CodeFile, SemanticIndex } from "../types";
import { discoverCodeFiles, detectLanguage } from "../file-discovery";
import { initializeTreeSitter, parseWithTreeSitter, isTreeSitterSupported } from "../parsers";
import { ExtractorFactory } from "../extractors";
import { generateFileId } from "../utils";
import { createLogger } from "../../utils/logger";

const logger = createLogger('SemanticAnalyzer');

// Global state for the semantic index
let globalIndex: SemanticIndex = {
  files: new Map(),
  symbols: new Map(),
  embeddings: new Map(),
  dependencyGraph: new Map(),
  reverseDependencies: new Map()
};

export async function indexCodebase(projectPath: string): Promise<SemanticIndex> {
  logger.startOperation('semantic codebase indexing', { projectPath });
  
  // Initialize Tree-sitter parser
  await initializeTreeSitter();
  
  // Reset global state
  globalIndex = {
    files: new Map(),
    symbols: new Map(),
    embeddings: new Map(),
    dependencyGraph: new Map(),
    reverseDependencies: new Map()
  };
  
  const files = await discoverCodeFiles(projectPath);
  logger.info(`Found ${files.length} code files`, { fileCount: files.length });

  // Phase 1: Parse and extract symbols
  logger.info('Phase 1: Parsing files and extracting symbols');
  for (let i = 0; i < files.length; i++) {
    const filePath = files[i];
    logger.debug(`Processing file ${i + 1}/${files.length}`, { filePath });
    await indexFile(filePath, projectPath);
  }

  // Phase 2: Build dependency graph
  logger.info('Phase 2: Building dependency graph');
  buildDependencyGraph();

  // Phase 3: Generate embeddings and store in ChromaDB
  logger.info('Phase 3: Generating embeddings and storing in ChromaDB');
  await generateEmbeddings();
  await storeEmbeddingsInChromaDB();

  logger.completeOperation('semantic codebase indexing', { 
    filesProcessed: files.length,
    symbolsExtracted: globalIndex.symbols.size,
    embeddingsGenerated: globalIndex.embeddings.size
  });
  return globalIndex;
}

async function indexFile(filePath: string, projectPath: string): Promise<void> {
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    const relativePath = path.relative(projectPath, filePath);
    const stats = await fs.stat(filePath);
    
    // Detect language using lang-detector
    const detectedLanguage = detectLanguage(content, filePath);
    
    // Parse AST using Tree-sitter
    let ast = null;
    let symbols: CodeSymbol[] = [];
    let imports: string[] = [];
    let exports: string[] = [];
    let dependencies: string[] = [];
    
    // Use Tree-sitter for all languages
    ast = parseWithTreeSitter(content, detectedLanguage);
    
    if (ast) {
      const extractor = ExtractorFactory.getExtractor(detectedLanguage);
      symbols = extractor.extractSymbols(content, filePath, relativePath, ast, content.split('\n'));
      imports = extractor.extractImports(ast);
      exports = extractor.extractExports(ast);
      dependencies = extractor.extractDependencies(ast);
    }
    
    const codeFile: CodeFile = {
      id: generateFileId(relativePath),
      path: relativePath,
      content,
      language: detectedLanguage,
      symbols: symbols.map(s => s.id),
      imports,
      exports,
      dependencies,
      lastModified: stats.mtime
    };

    globalIndex.files.set(codeFile.id, codeFile);
    
    // Add symbols to global index
    for (const symbol of symbols) {
      globalIndex.symbols.set(symbol.id, symbol);
    }

  } catch (error) {
    console.warn(`Failed to index file ${filePath}:`, error);
  }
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
  logger.startOperation('semantic embeddings generation');
  
  try {
    // Import embedding service dynamically to avoid circular dependencies
    const { generateEmbeddingsBatch } = await import("../vectorDB/embedding-service");
    
    // Generate embeddings for symbols
    const symbolTexts: string[] = [];
    const symbolIds: string[] = [];
    
    for (const [symbolId, symbol] of globalIndex.symbols) {
      const text = `${symbol.name}\n${symbol.signature}\n${symbol.documentation || ''}\n${symbol.context}`;
      symbolTexts.push(text);
      symbolIds.push(symbolId);
    }

    if (symbolTexts.length > 0) {
      logger.info(`Generating embeddings for ${symbolTexts.length} symbols`, { 
        symbolCount: symbolTexts.length 
      });
      const symbolEmbeddings = await generateEmbeddingsBatch(symbolTexts);
      
      for (let i = 0; i < symbolIds.length; i++) {
        const symbolId = symbolIds[i];
        const embedding = symbolEmbeddings[i];
        globalIndex.symbols.get(symbolId)!.embedding = embedding;
        globalIndex.embeddings.set(symbolId, embedding);
      }
      logger.info('Symbol embeddings generated successfully', { 
        count: symbolEmbeddings.length 
      });
    }

    // Generate embeddings for files
    const fileTexts: string[] = [];
    const fileIds: string[] = [];

    for (const [fileId, file] of globalIndex.files) {
      const text = `${file.path}\n${file.content.substring(0, 2000)}`; // Limit content for performance
      fileTexts.push(text);
      fileIds.push(fileId);
    }

    if (fileTexts.length > 0) {
      logger.info(`Generating embeddings for ${fileTexts.length} files`, { 
        fileCount: fileTexts.length 
      });
      const fileEmbeddings = await generateEmbeddingsBatch(fileTexts);
      
      for (let i = 0; i < fileIds.length; i++) {
        const fileId = fileIds[i];
        const embedding = fileEmbeddings[i];
        globalIndex.files.get(fileId)!.embedding = embedding;
        globalIndex.embeddings.set(fileId, embedding);
      }
      logger.info('File embeddings generated successfully', { 
        count: fileEmbeddings.length 
      });
    }

    logger.completeOperation('semantic embeddings generation', {
      totalEmbeddings: globalIndex.embeddings.size
    });
  } catch (error) {
    logger.failOperation('semantic embeddings generation', error);
    throw error; // No fallback - fail if embedding generation is not available
  }
}

async function storeEmbeddingsInChromaDB(): Promise<void> {
  try {
    logger.startOperation('ChromaDB storage');
    
    // Import ChromaDB service dynamically to avoid circular dependencies
    const { 
      initializeChromaDB, 
      storeSymbolsInChromaDB, 
      storeFilesInChromaDB, 
      clearChromaDBCollection 
    } = await import("../vectorDB/chromadb-service");
    
    // Initialize ChromaDB
    await initializeChromaDB();
    
    // Clear existing data
    await clearChromaDBCollection();
    
    // Store symbols and files
    await storeSymbolsInChromaDB(globalIndex.symbols);
    await storeFilesInChromaDB(globalIndex.files);
    
    logger.completeOperation('ChromaDB storage', {
      symbolsStored: globalIndex.symbols.size,
      filesStored: globalIndex.files.size
    });
  } catch (error) {
    logger.failOperation('ChromaDB storage', error);
    throw error; // No fallback - fail if ChromaDB is not available
  }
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
