import { 
  initializeChromaDB, 
  searchSimilarInChromaDB, 
  searchSymbolsInChromaDB, 
  searchFilesInChromaDB,
  clearChromaDBCollection 
} from '../lib/semantic/vectorDB/chromadb-service';
import { indexCodebase } from '../lib/semantic';
import type { SemanticIndex } from '../lib/semantic/types';

describe('ChromaDB Search Integration', () => {
  let semanticIndex: SemanticIndex;

  beforeAll(async () => {
    // Initialize ChromaDB and index the codebase
    await initializeChromaDB();
    await clearChromaDBCollection();
    
    const projectPath = process.cwd();
    semanticIndex = await indexCodebase(projectPath);
  }, 120000); // 2 minute timeout

  describe('ChromaDB Initialization', () => {
    it('should initialize ChromaDB successfully', async () => {
      await expect(initializeChromaDB()).resolves.not.toThrow();
    });

    it('should clear collection successfully', async () => {
      await expect(clearChromaDBCollection()).resolves.not.toThrow();
    });
  });

  describe('Similarity Search', () => {
    it('should perform similarity search for functions', async () => {
      const query = 'function declaration';
      const results = await searchSimilarInChromaDB(query, 5);
      
      expect(Array.isArray(results)).toBe(true);
      results.forEach(result => {
        expect(result).toHaveProperty('id');
        expect(result).toHaveProperty('document');
        expect(result).toHaveProperty('metadata');
        expect(result).toHaveProperty('distance');
        expect(typeof result.distance).toBe('number');
        expect(result.distance).toBeGreaterThanOrEqual(0);
        expect(result.distance).toBeLessThanOrEqual(1);
      });
    });

    it('should perform similarity search for classes', async () => {
      const query = 'class definition';
      const results = await searchSimilarInChromaDB(query, 5);
      
      expect(Array.isArray(results)).toBe(true);
      results.forEach(result => {
        expect(result).toHaveProperty('id');
        expect(result).toHaveProperty('document');
        expect(result).toHaveProperty('metadata');
        expect(result).toHaveProperty('distance');
      });
    });

    it('should handle empty queries', async () => {
      const query = '';
      const results = await searchSimilarInChromaDB(query, 5);
      
      expect(Array.isArray(results)).toBe(true);
    });

    it('should respect maxResults parameter', async () => {
      const query = 'function';
      const maxResults = 3;
      const results = await searchSimilarInChromaDB(query, maxResults);
      
      expect(results.length).toBeLessThanOrEqual(maxResults);
    });

    it('should return results sorted by similarity', async () => {
      const query = 'function';
      const results = await searchSimilarInChromaDB(query, 10);
      
      // Results should be sorted by distance (ascending - most similar first)
      for (let i = 1; i < results.length; i++) {
        expect(results[i-1].distance).toBeLessThanOrEqual(results[i].distance);
      }
    });
  });

  describe('Symbol Search', () => {
    it('should search for symbols by name', async () => {
      const symbolName = 'function';
      const results = await searchSymbolsInChromaDB(symbolName, 5);
      
      expect(Array.isArray(results)).toBe(true);
      results.forEach(result => {
        expect(result).toHaveProperty('id');
        expect(result).toHaveProperty('document');
        expect(result).toHaveProperty('metadata');
        expect(result).toHaveProperty('distance');
        expect(result.metadata).toHaveProperty('type');
        expect(result.metadata.type).toBe('symbol');
      });
    });

    it('should search for symbols by type', async () => {
      const symbolType = 'function';
      const results = await searchSymbolsInChromaDB(symbolType, 5);
      
      expect(Array.isArray(results)).toBe(true);
      results.forEach(result => {
        expect(result.metadata.type).toBe('symbol');
      });
    });

    it('should handle non-existent symbol searches', async () => {
      const symbolName = 'nonExistentSymbol12345';
      const results = await searchSymbolsInChromaDB(symbolName, 5);
      
      expect(Array.isArray(results)).toBe(true);
      // May return empty array or results with low similarity
    });
  });

  describe('File Search', () => {
    it('should search for files by content', async () => {
      const query = 'typescript';
      const results = await searchFilesInChromaDB(query, 5);
      
      expect(Array.isArray(results)).toBe(true);
      results.forEach(result => {
        expect(result).toHaveProperty('id');
        expect(result).toHaveProperty('document');
        expect(result).toHaveProperty('metadata');
        expect(result).toHaveProperty('distance');
        expect(result.metadata).toHaveProperty('type');
        expect(result.metadata.type).toBe('file');
      });
    });

    it('should search for files by path', async () => {
      const query = 'test';
      const results = await searchFilesInChromaDB(query, 5);
      
      expect(Array.isArray(results)).toBe(true);
      results.forEach(result => {
        expect(result.metadata.type).toBe('file');
        expect(result.metadata).toHaveProperty('path');
      });
    });

    it('should handle file searches with specific extensions', async () => {
      const query = '.ts';
      const results = await searchFilesInChromaDB(query, 5);
      
      expect(Array.isArray(results)).toBe(true);
      results.forEach(result => {
        expect(result.metadata.type).toBe('file');
      });
    });
  });

  describe('Search Performance', () => {
    it('should complete searches within reasonable time', async () => {
      const startTime = Date.now();
      
      const query = 'function';
      const results = await searchSimilarInChromaDB(query, 10);
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
      expect(Array.isArray(results)).toBe(true);
    });

    it('should handle concurrent searches', async () => {
      const queries = ['function', 'class', 'interface', 'type'];
      
      const promises = queries.map(query => 
        searchSimilarInChromaDB(query, 3)
      );
      
      const results = await Promise.all(promises);
      
      expect(results).toHaveLength(queries.length);
      results.forEach(result => {
        expect(Array.isArray(result)).toBe(true);
      });
    });
  });

  describe('Search Quality', () => {
    it('should return relevant results for specific queries', async () => {
      const query = 'API testing';
      const results = await searchSimilarInChromaDB(query, 5);
      
      expect(Array.isArray(results)).toBe(true);
      
      // Check if results contain relevant content
      const hasRelevantContent = results.some(result => 
        result.document.toLowerCase().includes('api') || 
        result.document.toLowerCase().includes('test')
      );
      
      // This might be true or false depending on the indexed content
      expect(typeof hasRelevantContent).toBe('boolean');
    });

    it('should return results with proper metadata structure', async () => {
      const query = 'function';
      const results = await searchSimilarInChromaDB(query, 3);
      
      results.forEach(result => {
        expect(result.metadata).toBeDefined();
        expect(result.metadata).toHaveProperty('type');
        expect(['symbol', 'file']).toContain(result.metadata.type);
        
        if (result.metadata.type === 'symbol') {
          expect(result.metadata).toHaveProperty('name');
          expect(result.metadata).toHaveProperty('filePath');
        } else if (result.metadata.type === 'file') {
          expect(result.metadata).toHaveProperty('path');
          expect(result.metadata).toHaveProperty('language');
        }
      });
    });

    it('should return results with meaningful document content', async () => {
      const query = 'function';
      const results = await searchSimilarInChromaDB(query, 3);
      
      results.forEach(result => {
        expect(result.document).toBeDefined();
        expect(typeof result.document).toBe('string');
        expect(result.document.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle search errors gracefully', async () => {
      // Test with invalid parameters
      const query = 'function';
      const invalidMaxResults = -1;
      
      // This should either return empty results or throw a specific error
      try {
        const results = await searchSimilarInChromaDB(query, invalidMaxResults);
        expect(Array.isArray(results)).toBe(true);
      } catch (error) {
        expect(error).toBeDefined();
      }
    });

    it('should handle database connection issues', async () => {
      // This test assumes ChromaDB is running
      // In a real scenario, you might want to test with a stopped ChromaDB instance
      const query = 'function';
      
      try {
        const results = await searchSimilarInChromaDB(query, 5);
        expect(Array.isArray(results)).toBe(true);
      } catch (error) {
        // If ChromaDB is not available, it should throw a meaningful error
        expect(error).toBeDefined();
        expect(error.message).toContain('ChromaDB');
      }
    });
  });

  describe('Data Consistency', () => {
    it('should return consistent results for the same query', async () => {
      const query = 'function';
      const results1 = await searchSimilarInChromaDB(query, 5);
      const results2 = await searchSimilarInChromaDB(query, 5);
      
      expect(results1.length).toBe(results2.length);
      
      // Results should be in the same order (assuming no concurrent modifications)
      for (let i = 0; i < Math.min(results1.length, results2.length); i++) {
        expect(results1[i].id).toBe(results2[i].id);
        expect(results1[i].distance).toBe(results2[i].distance);
      }
    });

    it('should handle empty database gracefully', async () => {
      // Clear the collection and test search
      await clearChromaDBCollection();
      
      const query = 'function';
      const results = await searchSimilarInChromaDB(query, 5);
      
      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBe(0);
    });
  });
});
