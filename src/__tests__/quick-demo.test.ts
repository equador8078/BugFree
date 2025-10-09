import { findSymbols } from '../lib/semantic';
import { retrieveContext } from '../lib/semantic/context-retrieval';
import { indexCodebase } from '../lib/semantic';
import type { ContextQuery } from '../lib/semantic/types';

describe('Quick Demo - Semantic Search', () => {
  let semanticIndex: any;

  beforeAll(async () => {
    const projectPath = process.cwd();
    semanticIndex = await indexCodebase(projectPath);
    global.semanticIndex = semanticIndex; // Make available globally for demo script
  }, 120000);

  it('should find isTestRelated function and show code lines', async () => {
    console.log('\n🔍 Searching for isTestRelated function...');
    
    // Method 1: Direct symbol search
    const symbols = findSymbols('isTestRelated');
    console.log(`\n📊 Found ${symbols.length} symbols matching 'isTestRelated':`);
    
    symbols.forEach((symbol, index) => {
      console.log(`\n${index + 1}. Symbol Details:`);
      console.log(`   Name: ${symbol.name}`);
      console.log(`   Type: ${symbol.type}`);
      console.log(`   File: ${symbol.filePath}`);
      console.log(`   Start Line: ${symbol.startLine}`);
      console.log(`   End Line: ${symbol.endLine}`);
      console.log(`   Signature: ${symbol.signature || 'N/A'}`);
      console.log(`   Context: ${symbol.context ? symbol.context.substring(0, 150) + '...' : 'N/A'}`);
    });

    // Method 2: Context retrieval
    console.log('\n🔍 Using context retrieval...');
    const query: ContextQuery = {
      query: 'isTestRelated',
      contextType: 'implementation',
      maxResults: 3
    };

    const contextResult = await retrieveContext(query, semanticIndex);
    
    console.log(`\n📊 Context Retrieval Results:`);
    console.log(`   Total Results: ${contextResult.summary.totalResults}`);
    console.log(`   Coverage: ${(contextResult.summary.coverage * 100).toFixed(1)}%`);
    console.log(`   Confidence: ${(contextResult.summary.confidence * 100).toFixed(1)}%`);
    
    console.log(`\n📝 Primary Context (${contextResult.primaryContext.length} results):`);
    contextResult.primaryContext.forEach((context, index) => {
      console.log(`\n${index + 1}. Context Details:`);
      console.log(`   Relevance Score: ${context.relevanceScore.toFixed(3)}`);
      console.log(`   Type: ${context.metadata.type}`);
      console.log(`   File Path: ${context.metadata.filePath}`);
      console.log(`   Line Number: ${context.metadata.lineNumber || 'N/A'}`);
      console.log(`   Function Name: ${context.metadata.functionName || 'N/A'}`);
      console.log(`   Code Snippet: ${context.codeSnippet ? context.codeSnippet.substring(0, 200) + '...' : 'N/A'}`);
      console.log(`   Context: ${context.context ? context.context.substring(0, 100) + '...' : 'N/A'}`);
    });

    // Verify we found something
    expect(symbols.length).toBeGreaterThan(0);
    expect(contextResult.primaryContext.length).toBeGreaterThan(0);
  });

  it('should show database statistics', () => {
    console.log('\n📊 Database Statistics:');
    console.log(`   Total Files Indexed: ${semanticIndex.files.size}`);
    console.log(`   Total Symbols Indexed: ${semanticIndex.symbols.size}`);
    console.log(`   Total Embeddings: ${semanticIndex.embeddings.size}`);
    
    // Show some sample symbols
    console.log('\n📝 Sample Symbols:');
    const symbolArray = Array.from(semanticIndex.symbols.values());
    symbolArray.slice(0, 10).forEach((symbol, index) => {
      console.log(`   ${index + 1}. ${symbol.name} (${symbol.type}) - ${symbol.filePath}:${symbol.startLine}`);
    });
  });
});
