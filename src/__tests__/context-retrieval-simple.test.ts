import { retrieveContext } from '../lib/semantic/context-retrieval';
import { indexCodebase } from '../lib/semantic';
import type { ContextQuery } from '../lib/semantic/types';

describe('Context Retrieval - Simple Tests', () => {
  let semanticIndex: any;

  beforeAll(async () => {
    const projectPath = process.cwd();
    semanticIndex = await indexCodebase(projectPath);
  }, 120000);

  it('should retrieve context for basic queries', async () => {
    const query: ContextQuery = {
      query: 'function',
      contextType: 'implementation',
      maxResults: 3
    };

    const result = await retrieveContext(query, semanticIndex);
    
    expect(result).toBeDefined();
    expect(result.primaryContext).toBeDefined();
    expect(Array.isArray(result.primaryContext)).toBe(true);
    expect(result.summary).toBeDefined();
    expect(typeof result.summary.totalResults).toBe('number');
    expect(typeof result.summary.coverage).toBe('number');
    expect(typeof result.summary.confidence).toBe('number');
  });

  it('should handle different context types', async () => {
    const contextTypes = ['debugging', 'testing', 'implementation', 'general'] as const;
    
    for (const contextType of contextTypes) {
      const query: ContextQuery = {
        query: 'test',
        contextType,
        maxResults: 2
      };

      const result = await retrieveContext(query, semanticIndex);
      
      expect(result).toBeDefined();
      expect(result.primaryContext).toBeDefined();
      expect(Array.isArray(result.primaryContext)).toBe(true);
    }
  });

  it('should return results with proper structure', async () => {
    const query: ContextQuery = {
      query: 'function',
      contextType: 'implementation',
      maxResults: 2
    };

    const result = await retrieveContext(query, semanticIndex);
    
    if (result.primaryContext.length > 0) {
      const context = result.primaryContext[0];
      
      expect(context).toHaveProperty('relevanceScore');
      expect(context).toHaveProperty('codeSnippet');
      expect(context).toHaveProperty('context');
      expect(context).toHaveProperty('metadata');
      
      expect(typeof context.relevanceScore).toBe('number');
      expect(typeof context.codeSnippet).toBe('string');
      expect(typeof context.context).toBe('string');
      expect(typeof context.metadata).toBe('object');
    }
  });
});
