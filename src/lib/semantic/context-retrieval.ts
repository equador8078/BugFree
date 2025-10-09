import type { SemanticIndex, CodeSymbol, CodeFile, ContextQuery, RetrievedContext, SmartContext } from "./types";
import { 
  initializeChromaDB, 
  searchSimilarInChromaDB, 
  searchSymbolsInChromaDB, 
  searchFilesInChromaDB 
} from "./vectorDB/chromadb-service";

const relevanceWeights = {
  exactMatch: 1.0,
  partialMatch: 0.7,
  semanticMatch: 0.5,
  contextMatch: 0.3,
  dependencyMatch: 0.2
};

export async function retrieveContext(query: ContextQuery, index: SemanticIndex): Promise<SmartContext> {
  console.log(`🔍 Retrieving context for: "${query.query}"`);
  
  try {
    // Use ChromaDB for semantic search
    await initializeChromaDB();
    
    const chromaResults = await performChromaSearch(query);
    const results = chromaResults.length > 0 ? chromaResults : await performSemanticSearch(query, index);
    
    const categorized = categorizeResults(results, query);
    const ranked = rankByRelevance(categorized, query);
    
    return {
      primaryContext: ranked.slice(0, 5),
      relatedContext: ranked.slice(5, 10),
      debuggingContext: filterByType(ranked, 'error', 'debugging'),
      testingContext: filterByType(ranked, 'test', 'testing'),
      implementationContext: filterByType(ranked, 'symbol', 'implementation'),
      summary: {
        totalResults: ranked.length,
        coverage: calculateCoverage(ranked, index),
        confidence: calculateConfidence(ranked, query)
      }
    };
  } catch (error) {
    console.error('❌ Error in ChromaDB search:', error);
    throw error; // No fallback - fail if ChromaDB is not available
  }
}

async function performChromaSearch(query: ContextQuery): Promise<RetrievedContext[]> {
  try {
    const results = await searchSimilarInChromaDB(query.query, query.maxResults || 20);
    
    return results.map((result: any) => ({
      relevanceScore: Math.max(0, 1 - result.distance), // Ensure non-negative scores
      codeSnippet: result.document,
      context: result.metadata.context || result.document.substring(0, 200),
      metadata: {
        type: result.metadata.type || 'symbol',
        filePath: result.metadata.filePath || result.metadata.path,
        lineNumber: result.metadata.startLine,
        functionName: result.metadata.name
      }
    }));
  } catch (error) {
    console.error('ChromaDB search error:', error);
    return [];
  }
}

async function performSemanticSearch(query: ContextQuery, index: SemanticIndex): Promise<RetrievedContext[]> {
  const results: RetrievedContext[] = [];
  const queryLower = query.query.toLowerCase();
  
  // Search symbols
  for (const symbol of index.symbols.values()) {
    if (query.fileScope && !query.fileScope.some(scope => symbol.filePath.includes(scope))) {
      continue;
    }
    
    const relevance = calculateRelevance(symbol, query);
    if (relevance > 0.1) {
      results.push({
        relevanceScore: relevance,
        symbol,
        codeSnippet: extractCodeSnippet(symbol),
        context: symbol.context,
        metadata: {
          type: mapSymbolType(symbol.type),
          filePath: symbol.filePath,
          lineNumber: symbol.startLine,
          functionName: symbol.name
        }
      });
    }
  }
  
  // Search files
  for (const file of index.files.values()) {
    if (query.fileScope && !query.fileScope.some(scope => file.path.includes(scope))) {
      continue;
    }
    
    const relevance = calculateFileRelevance(file, query);
    if (relevance > 0.1) {
      results.push({
        relevanceScore: relevance,
        file,
        codeSnippet: extractFileSnippet(file),
        context: extractFileContext(file),
        metadata: {
          type: 'file',
          filePath: file.path
        }
      });
    }
  }
  
  return results;
}

function calculateRelevance(symbol: CodeSymbol, query: ContextQuery): number {
  const queryLower = query.query.toLowerCase();
  let score = 0;
  
  // Exact name match
  if (symbol.name.toLowerCase() === queryLower) {
    score += relevanceWeights.exactMatch;
  }
  
  // Partial name match
  if (symbol.name.toLowerCase().includes(queryLower)) {
    score += relevanceWeights.partialMatch;
  }
  
  // Signature match
  if (symbol.signature?.toLowerCase().includes(queryLower)) {
    score += relevanceWeights.partialMatch;
  }
  
  // Context match
  if (symbol.context.toLowerCase().includes(queryLower)) {
    score += relevanceWeights.contextMatch;
  }
  
  // Type-specific scoring
  if (query.contextType === 'debugging' && symbol.type === 'route') {
    score += 0.3;
  }
  
  if (query.contextType === 'testing' && symbol.type === 'function') {
    score += 0.3;
  }
  
  if (query.contextType === 'implementation' && (symbol.type === 'class' || symbol.type === 'function')) {
    score += 0.3;
  }
  
  return Math.max(0, Math.min(score, 1.0));
}

function calculateFileRelevance(file: CodeFile, query: ContextQuery): number {
  const queryLower = query.query.toLowerCase();
  let score = 0;
  
  // File path match
  if (file.path.toLowerCase().includes(queryLower)) {
    score += relevanceWeights.partialMatch;
  }
  
  // Content match
  if (file.content.toLowerCase().includes(queryLower)) {
    score += relevanceWeights.contextMatch;
  }
  
  // Symbol count in file
  const symbolCount = file.symbols.length;
  if (symbolCount > 0) {
    score += Math.min(symbolCount * 0.05, 0.2);
  }
  
  return Math.max(0, Math.min(score, 1.0));
}

function categorizeResults(results: RetrievedContext[], query: ContextQuery): RetrievedContext[] {
  return results.map(result => {
    // Add context-specific categorization
    if (query.contextType === 'debugging') {
      if (isErrorRelated(result)) {
        result.metadata.type = 'error';
      }
    }
    
    if (query.contextType === 'testing') {
      if (isTestRelated(result)) {
        result.metadata.type = 'test';
      }
    }
    
    return result;
  });
}

function rankByRelevance(results: RetrievedContext[], query: ContextQuery): RetrievedContext[] {
  return results
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
    .slice(0, query.maxResults || 20);
}

function filterByType(results: RetrievedContext[], type: string, contextType: string): RetrievedContext[] {
  return results.filter(result => {
    if (contextType === 'debugging') {
      return result.metadata.type === 'error' || 
             result.symbol?.type === 'route' ||
             isErrorRelated(result);
    }
    
    if (contextType === 'testing') {
      return result.metadata.type === 'test' ||
             result.symbol?.type === 'function' ||
             isTestRelated(result);
    }
    
    if (contextType === 'implementation') {
      return result.metadata.type === 'symbol' ||
             result.symbol?.type === 'class' ||
             result.symbol?.type === 'function';
    }
    
    return result.metadata.type === type;
  });
}

function isErrorRelated(result: RetrievedContext): boolean {
  const errorKeywords = ['error', 'exception', 'catch', 'throw', 'fail', 'invalid'];
  const text = `${result.codeSnippet} ${result.context}`.toLowerCase();
  return errorKeywords.some(keyword => text.includes(keyword));
}

function isTestRelated(result: RetrievedContext): boolean {
  const testKeywords = ['test', 'spec', 'describe', 'it', 'expect', 'assert'];
  const text = `${result.codeSnippet} ${result.context}`.toLowerCase();
  return testKeywords.some(keyword => text.includes(keyword)) ||
         (!!result.metadata.filePath && result.metadata.filePath.includes('test')) ||
         (!!result.metadata.filePath && result.metadata.filePath.includes('spec'));
}

function extractCodeSnippet(symbol: CodeSymbol): string {
  // In production, extract actual code from file
  return `${symbol.signature}\n// Implementation at line ${symbol.startLine}`;
}

function extractFileSnippet(file: CodeFile): string {
  return file.content.substring(0, 500) + (file.content.length > 500 ? '...' : '');
}

function extractFileContext(file: CodeFile): string {
  return `File: ${file.path}\nSymbols: ${file.symbols.length}\nDependencies: ${file.dependencies.join(', ')}`;
}

function mapSymbolType(symbolType: string): RetrievedContext['metadata']['type'] {
  switch (symbolType) {
    case 'route': return 'route';
    case 'function': return 'symbol';
    case 'class': return 'symbol';
    default: return 'symbol';
  }
}

function calculateCoverage(results: RetrievedContext[], index: SemanticIndex): number {
  const uniqueFiles = new Set(results.map(r => r.metadata.filePath));
  const totalFiles = index.files.size;
  return Math.min(uniqueFiles.size / totalFiles, 1.0);
}

function calculateConfidence(results: RetrievedContext[], query: ContextQuery): number {
  if (results.length === 0) return 0;
  
  const avgRelevance = results.reduce((sum, r) => sum + r.relevanceScore, 0) / results.length;
  const hasExactMatch = results.some(r => r.relevanceScore >= 0.8);
  
  // Ensure confidence is always between 0 and 1
  const confidence = Math.max(0, Math.min(avgRelevance + (hasExactMatch ? 0.2 : 0), 1.0));
  return confidence;
}

// Specialized retrieval functions
export async function getDebuggingContext(errorMessage: string, index: SemanticIndex, endpoint?: string): Promise<RetrievedContext[]> {
  const query: ContextQuery = {
    query: errorMessage,
    contextType: 'debugging',
    maxResults: 10
  };
  
  const context = await retrieveContext(query, index);
  return context.debuggingContext;
}

export async function getTestingContext(endpoint: string, method: string, index: SemanticIndex): Promise<RetrievedContext[]> {
  const query: ContextQuery = {
    query: `${method} ${endpoint}`,
    contextType: 'testing',
    maxResults: 10
  };
  
  const context = await retrieveContext(query, index);
  return context.testingContext;
}

export async function getImplementationContext(symbolName: string, index: SemanticIndex): Promise<RetrievedContext[]> {
  const query: ContextQuery = {
    query: symbolName,
    contextType: 'implementation',
    maxResults: 5
  };
  
  const context = await retrieveContext(query, index);
  return context.implementationContext;
}

export async function getRelatedCode(symbolId: string, index: SemanticIndex): Promise<RetrievedContext[]> {
  const symbol = index.symbols.get(symbolId);
  if (!symbol) return [];
  
  const relatedSymbols = findRelatedSymbols(symbol, index);
  const results: RetrievedContext[] = [];
  
  for (const related of relatedSymbols) {
    results.push({
      relevanceScore: 0.8,
      symbol: related,
      codeSnippet: extractCodeSnippet(related),
      context: related.context,
      metadata: {
        type: mapSymbolType(related.type),
        filePath: related.filePath,
        lineNumber: related.startLine,
        functionName: related.name
      }
    });
  }
  
  return results;
}

function findRelatedSymbols(symbol: CodeSymbol, index: SemanticIndex): CodeSymbol[] {
  const related: CodeSymbol[] = [];
  
  // Find symbols that reference this one
  for (const otherSymbol of index.symbols.values()) {
    if (otherSymbol.dependencies.includes(symbol.name)) {
      related.push(otherSymbol);
    }
  }
  
  // Find symbols in the same file
  for (const otherSymbol of index.symbols.values()) {
    if (otherSymbol.filePath === symbol.filePath && otherSymbol.id !== symbol.id) {
      related.push(otherSymbol);
    }
  }
  
  return related.slice(0, 5); // Limit to 5 related symbols
}

// Legacy class wrapper for backward compatibility
export class ContextRetrievalSystem {
  private index: SemanticIndex;

  constructor(index: SemanticIndex) {
    this.index = index;
  }

  async retrieveContext(query: ContextQuery): Promise<SmartContext> {
    return retrieveContext(query, this.index);
  }

  async getDebuggingContext(errorMessage: string, endpoint?: string): Promise<RetrievedContext[]> {
    return getDebuggingContext(errorMessage, this.index, endpoint);
  }

  async getTestingContext(endpoint: string, method: string): Promise<RetrievedContext[]> {
    return getTestingContext(endpoint, method, this.index);
  }

  async getImplementationContext(symbolName: string): Promise<RetrievedContext[]> {
    return getImplementationContext(symbolName, this.index);
  }

  async getRelatedCode(symbolId: string): Promise<RetrievedContext[]> {
    return getRelatedCode(symbolId, this.index);
  }
}

export default ContextRetrievalSystem;
