import type { SemanticIndex, CodeSymbol, CodeFile, ContextQuery, RetrievedContext, SmartContext } from "./types";

export class ContextRetrievalSystem {
  private index: SemanticIndex;
  private relevanceWeights = {
    exactMatch: 1.0,
    partialMatch: 0.7,
    semanticMatch: 0.5,
    contextMatch: 0.3,
    dependencyMatch: 0.2
  };

  constructor(index: SemanticIndex) {
    this.index = index;
  }

  async retrieveContext(query: ContextQuery): Promise<SmartContext> {
    console.log(`🔍 Retrieving context for: "${query.query}"`);
    
    const results = await this.performSemanticSearch(query);
    const categorized = this.categorizeResults(results, query);
    const ranked = this.rankByRelevance(categorized, query);
    
    return {
      primaryContext: ranked.slice(0, 5),
      relatedContext: ranked.slice(5, 10),
      debuggingContext: this.filterByType(ranked, 'error', 'debugging'),
      testingContext: this.filterByType(ranked, 'test', 'testing'),
      implementationContext: this.filterByType(ranked, 'symbol', 'implementation'),
      summary: {
        totalResults: ranked.length,
        coverage: this.calculateCoverage(ranked),
        confidence: this.calculateConfidence(ranked, query)
      }
    };
  }

  private async performSemanticSearch(query: ContextQuery): Promise<RetrievedContext[]> {
    const results: RetrievedContext[] = [];
    const queryLower = query.query.toLowerCase();
    
    // Search symbols
    for (const symbol of this.index.symbols.values()) {
      if (query.fileScope && !query.fileScope.some(scope => symbol.filePath.includes(scope))) {
        continue;
      }
      
      const relevance = this.calculateRelevance(symbol, query);
      if (relevance > 0.1) {
        results.push({
          relevanceScore: relevance,
          symbol,
          codeSnippet: this.extractCodeSnippet(symbol),
          context: symbol.context,
          metadata: {
            type: this.mapSymbolType(symbol.type),
            filePath: symbol.filePath,
            lineNumber: symbol.startLine,
            functionName: symbol.name
          }
        });
      }
    }
    
    // Search files
    for (const file of this.index.files.values()) {
      if (query.fileScope && !query.fileScope.some(scope => file.path.includes(scope))) {
        continue;
      }
      
      const relevance = this.calculateFileRelevance(file, query);
      if (relevance > 0.1) {
        results.push({
          relevanceScore: relevance,
          file,
          codeSnippet: this.extractFileSnippet(file),
          context: this.extractFileContext(file),
          metadata: {
            type: 'file',
            filePath: file.path
          }
        });
      }
    }
    
    return results;
  }

  private calculateRelevance(symbol: CodeSymbol, query: ContextQuery): number {
    const queryLower = query.query.toLowerCase();
    let score = 0;
    
    // Exact name match
    if (symbol.name.toLowerCase() === queryLower) {
      score += this.relevanceWeights.exactMatch;
    }
    
    // Partial name match
    if (symbol.name.toLowerCase().includes(queryLower)) {
      score += this.relevanceWeights.partialMatch;
    }
    
    // Signature match
    if (symbol.signature?.toLowerCase().includes(queryLower)) {
      score += this.relevanceWeights.partialMatch;
    }
    
    // Context match
    if (symbol.context.toLowerCase().includes(queryLower)) {
      score += this.relevanceWeights.contextMatch;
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
    
    return Math.min(score, 1.0);
  }

  private calculateFileRelevance(file: CodeFile, query: ContextQuery): number {
    const queryLower = query.query.toLowerCase();
    let score = 0;
    
    // File path match
    if (file.path.toLowerCase().includes(queryLower)) {
      score += this.relevanceWeights.partialMatch;
    }
    
    // Content match
    if (file.content.toLowerCase().includes(queryLower)) {
      score += this.relevanceWeights.contextMatch;
    }
    
    // Symbol count in file
    const symbolCount = file.symbols.length;
    if (symbolCount > 0) {
      score += Math.min(symbolCount * 0.05, 0.2);
    }
    
    return Math.min(score, 1.0);
  }

  private categorizeResults(results: RetrievedContext[], query: ContextQuery): RetrievedContext[] {
    return results.map(result => {
      // Add context-specific categorization
      if (query.contextType === 'debugging') {
        if (this.isErrorRelated(result)) {
          result.metadata.type = 'error';
        }
      }
      
      if (query.contextType === 'testing') {
        if (this.isTestRelated(result)) {
          result.metadata.type = 'test';
        }
      }
      
      return result;
    });
  }

  private rankByRelevance(results: RetrievedContext[], query: ContextQuery): RetrievedContext[] {
    return results
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      .slice(0, query.maxResults || 20);
  }

  private filterByType(results: RetrievedContext[], type: string, contextType: string): RetrievedContext[] {
    return results.filter(result => {
      if (contextType === 'debugging') {
        return result.metadata.type === 'error' || 
               result.symbol?.type === 'route' ||
               this.isErrorRelated(result);
      }
      
      if (contextType === 'testing') {
        return result.metadata.type === 'test' ||
               result.symbol?.type === 'function' ||
               this.isTestRelated(result);
      }
      
      if (contextType === 'implementation') {
        return result.metadata.type === 'symbol' ||
               result.symbol?.type === 'class' ||
               result.symbol?.type === 'function';
      }
      
      return result.metadata.type === type;
    });
  }

  private isErrorRelated(result: RetrievedContext): boolean {
    const errorKeywords = ['error', 'exception', 'catch', 'throw', 'fail', 'invalid'];
    const text = `${result.codeSnippet} ${result.context}`.toLowerCase();
    return errorKeywords.some(keyword => text.includes(keyword));
  }

  private isTestRelated(result: RetrievedContext): boolean {
    const testKeywords = ['test', 'spec', 'describe', 'it', 'expect', 'assert'];
    const text = `${result.codeSnippet} ${result.context}`.toLowerCase();
    return testKeywords.some(keyword => text.includes(keyword)) ||
           result.metadata.filePath.includes('test') ||
           result.metadata.filePath.includes('spec');
  }

  private extractCodeSnippet(symbol: CodeSymbol): string {
    // In production, extract actual code from file
    return `${symbol.signature}\n// Implementation at line ${symbol.startLine}`;
  }

  private extractFileSnippet(file: CodeFile): string {
    return file.content.substring(0, 500) + (file.content.length > 500 ? '...' : '');
  }

  private extractFileContext(file: CodeFile): string {
    return `File: ${file.path}\nSymbols: ${file.symbols.length}\nDependencies: ${file.dependencies.join(', ')}`;
  }

  private mapSymbolType(symbolType: string): RetrievedContext['metadata']['type'] {
    switch (symbolType) {
      case 'route': return 'route';
      case 'function': return 'symbol';
      case 'class': return 'symbol';
      default: return 'symbol';
    }
  }

  private calculateCoverage(results: RetrievedContext[]): number {
    const uniqueFiles = new Set(results.map(r => r.metadata.filePath));
    const totalFiles = this.index.files.size;
    return Math.min(uniqueFiles.size / totalFiles, 1.0);
  }

  private calculateConfidence(results: RetrievedContext[], query: ContextQuery): number {
    if (results.length === 0) return 0;
    
    const avgRelevance = results.reduce((sum, r) => sum + r.relevanceScore, 0) / results.length;
    const hasExactMatch = results.some(r => r.relevanceScore >= 0.8);
    
    return Math.min(avgRelevance + (hasExactMatch ? 0.2 : 0), 1.0);
  }

  // Specialized retrieval methods
  async getDebuggingContext(errorMessage: string, endpoint?: string): Promise<RetrievedContext[]> {
    const query: ContextQuery = {
      query: errorMessage,
      contextType: 'debugging',
      maxResults: 10
    };
    
    const context = await this.retrieveContext(query);
    return context.debuggingContext;
  }

  async getTestingContext(endpoint: string, method: string): Promise<RetrievedContext[]> {
    const query: ContextQuery = {
      query: `${method} ${endpoint}`,
      contextType: 'testing',
      maxResults: 10
    };
    
    const context = await this.retrieveContext(query);
    return context.testingContext;
  }

  async getImplementationContext(symbolName: string): Promise<RetrievedContext[]> {
    const query: ContextQuery = {
      query: symbolName,
      contextType: 'implementation',
      maxResults: 5
    };
    
    const context = await this.retrieveContext(query);
    return context.implementationContext;
  }

  async getRelatedCode(symbolId: string): Promise<RetrievedContext[]> {
    const symbol = this.index.symbols.get(symbolId);
    if (!symbol) return [];
    
    const relatedSymbols = this.findRelatedSymbols(symbol);
    const results: RetrievedContext[] = [];
    
    for (const related of relatedSymbols) {
      results.push({
        relevanceScore: 0.8,
        symbol: related,
        codeSnippet: this.extractCodeSnippet(related),
        context: related.context,
        metadata: {
          type: this.mapSymbolType(related.type),
          filePath: related.filePath,
          lineNumber: related.startLine,
          functionName: related.name
        }
      });
    }
    
    return results;
  }

  private findRelatedSymbols(symbol: CodeSymbol): CodeSymbol[] {
    const related: CodeSymbol[] = [];
    
    // Find symbols that reference this one
    for (const otherSymbol of this.index.symbols.values()) {
      if (otherSymbol.dependencies.includes(symbol.name)) {
        related.push(otherSymbol);
      }
    }
    
    // Find symbols in the same file
    for (const otherSymbol of this.index.symbols.values()) {
      if (otherSymbol.filePath === symbol.filePath && otherSymbol.id !== symbol.id) {
        related.push(otherSymbol);
      }
    }
    
    return related.slice(0, 5); // Limit to 5 related symbols
  }
}

export default ContextRetrievalSystem;
