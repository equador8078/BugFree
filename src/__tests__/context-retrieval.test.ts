import { 
  retrieveContext, 
  getDebuggingContext, 
  getTestingContext, 
  getImplementationContext, 
  getRelatedCode 
} from '../lib/semantic/context-retrieval';
import { indexCodebase, getIndex } from '../lib/semantic';
import type { SemanticIndex, ContextQuery, RetrievedContext } from '../lib/semantic/types';

describe('Context Retrieval System', () => {
  let semanticIndex: SemanticIndex;

  beforeAll(async () => {
    // Initialize semantic index with test data
    const projectPath = process.cwd();
    semanticIndex = await indexCodebase(projectPath);
  }, 120000); // 2 minute timeout

  describe('Basic Context Retrieval', () => {
    it('should retrieve context for function queries', async () => {
      const query: ContextQuery = {
        query: 'function',
        contextType: 'implementation',
        maxResults: 5
      };

      const result = await retrieveContext(query, semanticIndex);
      
      expect(result).toBeDefined();
      expect(result.primaryContext).toBeDefined();
      expect(Array.isArray(result.primaryContext)).toBe(true);
      expect(result.summary).toBeDefined();
      expect(result.summary.totalResults).toBeGreaterThanOrEqual(0);
      expect(result.summary.coverage).toBeGreaterThanOrEqual(0);
      expect(result.summary.confidence).toBeGreaterThanOrEqual(0);
    });

    it('should retrieve context for class queries', async () => {
      const query: ContextQuery = {
        query: 'class',
        contextType: 'implementation',
        maxResults: 5
      };

      const result = await retrieveContext(query, semanticIndex);
      
      expect(result).toBeDefined();
      expect(result.primaryContext).toBeDefined();
      expect(Array.isArray(result.primaryContext)).toBe(true);
    });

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

    it('should respect maxResults parameter', async () => {
      const query: ContextQuery = {
        query: 'function',
        contextType: 'implementation',
        maxResults: 3
      };

      const result = await retrieveContext(query, semanticIndex);
      
      expect(result.primaryContext.length).toBeLessThanOrEqual(3);
      expect(result.relatedContext.length).toBeLessThanOrEqual(5); // relatedContext is sliced to 5
    });
  });

  describe('Context Type Filtering', () => {
    it('should filter results by debugging context type', async () => {
      const query: ContextQuery = {
        query: 'error',
        contextType: 'debugging',
        maxResults: 10
      };

      const result = await retrieveContext(query, semanticIndex);
      
      expect(result.debuggingContext).toBeDefined();
      expect(Array.isArray(result.debuggingContext)).toBe(true);
      
      // Check if debugging context contains error-related results
      result.debuggingContext.forEach(context => {
        expect(context.metadata.type).toMatch(/error|symbol/);
      });
    });

    it('should filter results by testing context type', async () => {
      const query: ContextQuery = {
        query: 'test',
        contextType: 'testing',
        maxResults: 10
      };

      const result = await retrieveContext(query, semanticIndex);
      
      expect(result.testingContext).toBeDefined();
      expect(Array.isArray(result.testingContext)).toBe(true);
      
      // Check if testing context contains test-related results
      result.testingContext.forEach(context => {
        expect(context.metadata.type).toMatch(/test|symbol/);
      });
    });

    it('should filter results by implementation context type', async () => {
      const query: ContextQuery = {
        query: 'function',
        contextType: 'implementation',
        maxResults: 10
      };

      const result = await retrieveContext(query, semanticIndex);
      
      expect(result.implementationContext).toBeDefined();
      expect(Array.isArray(result.implementationContext)).toBe(true);
      
      // Check if implementation context contains symbol-related results
      result.implementationContext.forEach(context => {
        expect(context.metadata.type).toMatch(/symbol/);
      });
    });
  });

  describe('Specialized Retrieval Functions', () => {
    it('should get debugging context for error messages', async () => {
      const errorMessage = 'TypeError: Cannot read property';
      const result = await getDebuggingContext(errorMessage, semanticIndex);
      
      expect(Array.isArray(result)).toBe(true);
      result.forEach(context => {
        expect(context).toHaveProperty('relevanceScore');
        expect(context).toHaveProperty('codeSnippet');
        expect(context).toHaveProperty('context');
        expect(context).toHaveProperty('metadata');
      });
    });

    it('should get testing context for API endpoints', async () => {
      const endpoint = '/api/users';
      const method = 'GET';
      const result = await getTestingContext(endpoint, method, semanticIndex);
      
      expect(Array.isArray(result)).toBe(true);
      result.forEach(context => {
        expect(context).toHaveProperty('relevanceScore');
        expect(context).toHaveProperty('codeSnippet');
        expect(context).toHaveProperty('context');
        expect(context).toHaveProperty('metadata');
      });
    });

    it('should get implementation context for symbol names', async () => {
      const symbolName = 'indexCodebase';
      const result = await getImplementationContext(symbolName, semanticIndex);
      
      expect(Array.isArray(result)).toBe(true);
      result.forEach(context => {
        expect(context).toHaveProperty('relevanceScore');
        expect(context).toHaveProperty('codeSnippet');
        expect(context).toHaveProperty('context');
        expect(context).toHaveProperty('metadata');
      });
    });

    it('should get related code for symbol IDs', async () => {
      const index = getIndex();
      const symbolIds = Array.from(index.symbols.keys());
      
      if (symbolIds.length > 0) {
        const symbolId = symbolIds[0];
        const result = await getRelatedCode(symbolId, semanticIndex);
        
        expect(Array.isArray(result)).toBe(true);
        result.forEach(context => {
          expect(context).toHaveProperty('relevanceScore');
          expect(context).toHaveProperty('symbol');
          expect(context).toHaveProperty('codeSnippet');
          expect(context).toHaveProperty('context');
          expect(context).toHaveProperty('metadata');
        });
      }
    });
  });

  describe('Relevance Scoring', () => {
    it('should return results with relevance scores', async () => {
      const query: ContextQuery = {
        query: 'function',
        contextType: 'implementation',
        maxResults: 5
      };

      const result = await retrieveContext(query, semanticIndex);
      
      result.primaryContext.forEach(context => {
        expect(context.relevanceScore).toBeDefined();
        expect(typeof context.relevanceScore).toBe('number');
        expect(context.relevanceScore).toBeGreaterThanOrEqual(0);
        expect(context.relevanceScore).toBeLessThanOrEqual(1);
      });
    });

    it('should rank results by relevance score', async () => {
      const query: ContextQuery = {
        query: 'function',
        contextType: 'implementation',
        maxResults: 10
      };

      const result = await retrieveContext(query, semanticIndex);
      
      // Check if results are sorted by relevance score (descending)
      for (let i = 1; i < result.primaryContext.length; i++) {
        expect(result.primaryContext[i-1].relevanceScore)
          .toBeGreaterThanOrEqual(result.primaryContext[i].relevanceScore);
      }
    });
  });

  describe('Metadata Structure', () => {
    it('should return proper metadata structure', async () => {
      const query: ContextQuery = {
        query: 'function',
        contextType: 'implementation',
        maxResults: 5
      };

      const result = await retrieveContext(query, semanticIndex);
      
      result.primaryContext.forEach(context => {
        expect(context.metadata).toBeDefined();
        expect(context.metadata).toHaveProperty('type');
        expect(context.metadata).toHaveProperty('filePath');
        expect(['symbol', 'file', 'route', 'error', 'test']).toContain(context.metadata.type);
        expect(typeof context.metadata.filePath).toBe('string');
      });
    });

    it('should include line numbers when available', async () => {
      const query: ContextQuery = {
        query: 'function',
        contextType: 'implementation',
        maxResults: 5
      };

      const result = await retrieveContext(query, semanticIndex);
      
      result.primaryContext.forEach(context => {
        if (context.metadata.lineNumber) {
          expect(typeof context.metadata.lineNumber).toBe('number');
          expect(context.metadata.lineNumber).toBeGreaterThan(0);
        }
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid semantic index gracefully', async () => {
      const emptyIndex: SemanticIndex = {
        files: new Map(),
        symbols: new Map(),
        embeddings: new Map(),
        dependencyGraph: new Map(),
        reverseDependencies: new Map()
      };

      const query: ContextQuery = {
        query: 'function',
        contextType: 'implementation',
        maxResults: 5
      };

      const result = await retrieveContext(query, emptyIndex);
      
      expect(result).toBeDefined();
      expect(result.primaryContext).toBeDefined();
      expect(Array.isArray(result.primaryContext)).toBe(true);
      expect(result.summary.totalResults).toBe(0);
    });

    it('should handle getRelatedCode with invalid symbol ID', async () => {
      const invalidSymbolId = 'invalid-symbol-id';
      const result = await getRelatedCode(invalidSymbolId, semanticIndex);
      
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(0);
    });
  });

  describe('Performance and Limits', () => {
    it('should complete within reasonable time', async () => {
      const startTime = Date.now();
      
      const query: ContextQuery = {
        query: 'function',
        contextType: 'implementation',
        maxResults: 20
      };

      const result = await retrieveContext(query, semanticIndex);
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      expect(duration).toBeLessThan(10000); // Should complete within 10 seconds
      expect(result).toBeDefined();
    });

    it('should handle large result sets efficiently', async () => {
      const query: ContextQuery = {
        query: 'function',
        contextType: 'implementation',
        maxResults: 100
      };

      const result = await retrieveContext(query, semanticIndex);
      
      expect(result.primaryContext.length).toBeLessThanOrEqual(5); // primaryContext is limited to 5
      expect(result.relatedContext.length).toBeLessThanOrEqual(5); // relatedContext is limited to 5
    });
  });

  describe('Context Quality', () => {
    it('should return meaningful code snippets', async () => {
      const query: ContextQuery = {
        query: 'function',
        contextType: 'implementation',
        maxResults: 5
      };

      const result = await retrieveContext(query, semanticIndex);
      
      result.primaryContext.forEach(context => {
        expect(context.codeSnippet).toBeDefined();
        expect(typeof context.codeSnippet).toBe('string');
        expect(context.codeSnippet.length).toBeGreaterThan(0);
      });
    });

    it('should return meaningful context information', async () => {
      const query: ContextQuery = {
        query: 'function',
        contextType: 'implementation',
        maxResults: 5
      };

      const result = await retrieveContext(query, semanticIndex);
      
      result.primaryContext.forEach(context => {
        expect(context.context).toBeDefined();
        expect(typeof context.context).toBe('string');
        expect(context.context.length).toBeGreaterThan(0);
      });
    });

    it('should provide accurate coverage and confidence metrics', async () => {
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
  });
});
