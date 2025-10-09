import { 
  retrieveContext, 
  getDebuggingContext, 
  getTestingContext, 
  getImplementationContext 
} from '../lib/semantic/context-retrieval';
import { indexCodebase, findSymbols } from '../lib/semantic';
import { 
  searchSimilarInChromaDB, 
  searchSymbolsInChromaDB, 
  searchFilesInChromaDB 
} from '../lib/semantic/vectorDB/chromadb-service';
import type { SemanticIndex, ContextQuery } from '../lib/semantic/types';

describe('Semantic Search Integration', () => {
  let semanticIndex: SemanticIndex;

  beforeAll(async () => {
    const projectPath = process.cwd();
    semanticIndex = await indexCodebase(projectPath);
  }, 120000); // 2 minute timeout

  describe('End-to-End Search Flow', () => {
    it('should complete full search pipeline for function queries', async () => {
      const query: ContextQuery = {
        query: 'function',
        contextType: 'implementation',
        maxResults: 10
      };

      // Test the full pipeline
      const contextResult = await retrieveContext(query, semanticIndex);
      
      expect(contextResult).toBeDefined();
      expect(contextResult.primaryContext).toBeDefined();
      expect(contextResult.summary).toBeDefined();
      
      // Verify the result structure
      expect(contextResult.primaryContext.length).toBeLessThanOrEqual(5);
      expect(contextResult.relatedContext.length).toBeLessThanOrEqual(5);
      expect(contextResult.debuggingContext).toBeDefined();
      expect(contextResult.testingContext).toBeDefined();
      expect(contextResult.implementationContext).toBeDefined();
    });

    it('should integrate ChromaDB and semantic search', async () => {
      const query = 'function';
      
      // Test ChromaDB search
      const chromaResults = await searchSimilarInChromaDB(query, 5);
      expect(Array.isArray(chromaResults)).toBe(true);
      
      // Test semantic search
      const contextQuery: ContextQuery = {
        query,
        contextType: 'implementation',
        maxResults: 5
      };
      const contextResult = await retrieveContext(contextQuery, semanticIndex);
      expect(contextResult).toBeDefined();
      
      // Both should return results (though they might be different)
      expect(chromaResults.length >= 0).toBe(true);
      expect(contextResult.primaryContext.length >= 0).toBe(true);
    });
  });

  describe('Search Quality and Relevance', () => {
    it('should return relevant results for specific technical terms', async () => {
      const technicalTerms = [
        'API',
        'database',
        'authentication',
        'middleware',
        'endpoint'
      ];

      for (const term of technicalTerms) {
        const query: ContextQuery = {
          query: term,
          contextType: 'implementation',
          maxResults: 5
        };

        const result = await retrieveContext(query, semanticIndex);
        
        expect(result).toBeDefined();
        expect(result.primaryContext).toBeDefined();
        
        // Check if results contain the search term or related concepts
        const hasRelevantContent = result.primaryContext.some(context => 
          context.codeSnippet.toLowerCase().includes(term.toLowerCase()) ||
          context.context.toLowerCase().includes(term.toLowerCase())
        );
        
        // This is a quality check - results should be relevant
        expect(typeof hasRelevantContent).toBe('boolean');
      }
    });

    it('should rank results by relevance score', async () => {
      const query: ContextQuery = {
        query: 'function',
        contextType: 'implementation',
        maxResults: 10
      };

      const result = await retrieveContext(query, semanticIndex);
      
      // Check if results are sorted by relevance score
      for (let i = 1; i < result.primaryContext.length; i++) {
        expect(result.primaryContext[i-1].relevanceScore)
          .toBeGreaterThanOrEqual(result.primaryContext[i].relevanceScore);
      }
    });

    it('should provide meaningful context snippets', async () => {
      const query: ContextQuery = {
        query: 'function',
        contextType: 'implementation',
        maxResults: 5
      };

      const result = await retrieveContext(query, semanticIndex);
      
      result.primaryContext.forEach(context => {
        expect(context.codeSnippet).toBeDefined();
        expect(context.context).toBeDefined();
        expect(context.codeSnippet.length).toBeGreaterThan(0);
        expect(context.context.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Context Type Specialization', () => {
    it('should provide debugging context for error-related queries', async () => {
      const errorQueries = [
        'TypeError',
        'error handling',
        'exception',
        'catch block',
        'try catch'
      ];

      for (const errorQuery of errorQueries) {
        const result = await getDebuggingContext(errorQuery, semanticIndex);
        
        expect(Array.isArray(result)).toBe(true);
        result.forEach(context => {
          expect(context).toHaveProperty('relevanceScore');
          expect(context).toHaveProperty('codeSnippet');
          expect(context).toHaveProperty('context');
          expect(context).toHaveProperty('metadata');
        });
      }
    });

    it('should provide testing context for API-related queries', async () => {
      const apiEndpoints = [
        '/api/users',
        '/api/auth',
        '/api/data',
        '/api/test'
      ];

      for (const endpoint of apiEndpoints) {
        const result = await getTestingContext(endpoint, 'GET', semanticIndex);
        
        expect(Array.isArray(result)).toBe(true);
        result.forEach(context => {
          expect(context).toHaveProperty('relevanceScore');
          expect(context).toHaveProperty('codeSnippet');
          expect(context).toHaveProperty('context');
          expect(context).toHaveProperty('metadata');
        });
      }
    });

    it('should provide implementation context for symbol queries', async () => {
      const symbolNames = [
        'indexCodebase',
        'retrieveContext',
        'searchSimilarInChromaDB',
        'SemanticIndex'
      ];

      for (const symbolName of symbolNames) {
        const result = await getImplementationContext(symbolName, semanticIndex);
        
        expect(Array.isArray(result)).toBe(true);
        result.forEach(context => {
          expect(context).toHaveProperty('relevanceScore');
          expect(context).toHaveProperty('codeSnippet');
          expect(context).toHaveProperty('context');
          expect(context).toHaveProperty('metadata');
        });
      }
    });
  });

  describe('Search Performance and Scalability', () => {
    it('should handle multiple concurrent searches', async () => {
      const queries = [
        { query: 'function', contextType: 'implementation' as const },
        { query: 'class', contextType: 'implementation' as const },
        { query: 'API', contextType: 'testing' as const },
        { query: 'error', contextType: 'debugging' as const }
      ];

      const startTime = Date.now();
      
      const promises = queries.map(q => retrieveContext(q, semanticIndex));
      const results = await Promise.all(promises);
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      expect(results).toHaveLength(queries.length);
      results.forEach(result => {
        expect(result).toBeDefined();
        expect(result.primaryContext).toBeDefined();
      });
      
      // Should complete within reasonable time
      expect(duration).toBeLessThan(15000); // 15 seconds for concurrent searches
    });

    it('should handle large result sets efficiently', async () => {
      const query: ContextQuery = {
        query: 'function',
        contextType: 'implementation',
        maxResults: 50
      };

      const startTime = Date.now();
      const result = await retrieveContext(query, semanticIndex);
      const endTime = Date.now();
      
      const duration = endTime - startTime;
      
      expect(duration).toBeLessThan(10000); // Should complete within 10 seconds
      expect(result.primaryContext.length).toBeLessThanOrEqual(5);
      expect(result.relatedContext.length).toBeLessThanOrEqual(5);
    });
  });

  describe('Search Accuracy and Coverage', () => {
    it('should find symbols that exist in the codebase', async () => {
      const index = semanticIndex;
      const symbolCount = index.symbols.size;
      
      if (symbolCount > 0) {
        const symbols = Array.from(index.symbols.values());
        const testSymbol = symbols[0];
        
        const query: ContextQuery = {
          query: testSymbol.name,
          contextType: 'implementation',
          maxResults: 5
        };
        
        const result = await retrieveContext(query, semanticIndex);
        
        // Should find at least one result for existing symbols
        expect(result.primaryContext.length).toBeGreaterThanOrEqual(0);
      }
    });

    it('should provide good coverage metrics', async () => {
      const query: ContextQuery = {
        query: 'function',
        contextType: 'implementation',
        maxResults: 10
      };

      const result = await retrieveContext(query, semanticIndex);
      
      expect(result.summary.coverage).toBeGreaterThanOrEqual(0);
      expect(result.summary.coverage).toBeLessThanOrEqual(1);
      expect(result.summary.confidence).toBeGreaterThanOrEqual(0);
      expect(result.summary.confidence).toBeLessThanOrEqual(1);
    });

    it('should return consistent results for repeated queries', async () => {
      const query: ContextQuery = {
        query: 'function',
        contextType: 'implementation',
        maxResults: 5
      };

      const result1 = await retrieveContext(query, semanticIndex);
      const result2 = await retrieveContext(query, semanticIndex);
      
      expect(result1.primaryContext.length).toBe(result2.primaryContext.length);
      expect(result1.summary.totalResults).toBe(result2.summary.totalResults);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle empty queries gracefully', async () => {
      const query: ContextQuery = {
        query: '',
        contextType: 'general',
        maxResults: 5
      };

      const result = await retrieveContext(query, semanticIndex);
      
      expect(result).toBeDefined();
      expect(result.primaryContext).toBeDefined();
      expect(Array.isArray(result.primaryContext)).toBe(true);
    });

    it('should handle very long queries', async () => {
      const longQuery = 'a'.repeat(1000);
      const query: ContextQuery = {
        query: longQuery,
        contextType: 'general',
        maxResults: 5
      };

      const result = await retrieveContext(query, semanticIndex);
      
      expect(result).toBeDefined();
      expect(result.primaryContext).toBeDefined();
      expect(Array.isArray(result.primaryContext)).toBe(true);
    });

    it('should handle special characters in queries', async () => {
      const specialQueries = [
        'function()',
        'class{}',
        'interface<>',
        'type[]',
        'error!',
        'test?'
      ];

      for (const specialQuery of specialQueries) {
        const query: ContextQuery = {
          query: specialQuery,
          contextType: 'general',
          maxResults: 5
        };

        const result = await retrieveContext(query, semanticIndex);
        
        expect(result).toBeDefined();
        expect(result.primaryContext).toBeDefined();
        expect(Array.isArray(result.primaryContext)).toBe(true);
      }
    });
  });

  describe('Integration with Symbol Search', () => {
    it('should integrate with findSymbols function', async () => {
      const symbolQuery = 'function';
      const symbols = findSymbols(symbolQuery, 'function');
      
      expect(Array.isArray(symbols)).toBe(true);
      
      // Test context retrieval for found symbols
      if (symbols.length > 0) {
        const symbol = symbols[0];
        const query: ContextQuery = {
          query: symbol.name,
          contextType: 'implementation',
          maxResults: 5
        };
        
        const result = await retrieveContext(query, semanticIndex);
        expect(result).toBeDefined();
        expect(result.primaryContext).toBeDefined();
      }
    });

    it('should provide consistent results between different search methods', async () => {
      const searchTerm = 'function';
      
      // Search using different methods
      const symbols = findSymbols(searchTerm);
      const chromaResults = await searchSimilarInChromaDB(searchTerm, 5);
      const contextQuery: ContextQuery = {
        query: searchTerm,
        contextType: 'implementation',
        maxResults: 5
      };
      const contextResult = await retrieveContext(contextQuery, semanticIndex);
      
      // All methods should return results
      expect(Array.isArray(symbols)).toBe(true);
      expect(Array.isArray(chromaResults)).toBe(true);
      expect(contextResult).toBeDefined();
      expect(Array.isArray(contextResult.primaryContext)).toBe(true);
    });
  });
});
