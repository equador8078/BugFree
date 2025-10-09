import { retrieveContext, getImplementationContext } from '../lib/semantic/context-retrieval';
import { indexCodebase, findSymbols } from '../lib/semantic';
import type { ContextQuery } from '../lib/semantic/types';

describe('Semantic Search Demo - Code Line Retrieval', () => {
  let semanticIndex: any;

  beforeAll(async () => {
    const projectPath = process.cwd();
    semanticIndex = await indexCodebase(projectPath);
  }, 120000); // 2 minute timeout

  it('should retrieve code lines for isTestRelated function', async () => {
    console.log('\n🔍 Searching for isTestRelated function...');
    
    // Method 1: Using findSymbols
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
      console.log(`   Context: ${symbol.context.substring(0, 100)}...`);
    });

    // Method 2: Using context retrieval
    const query: ContextQuery = {
      query: 'isTestRelated',
      contextType: 'implementation',
      maxResults: 5
    };

    console.log('\n🔍 Using context retrieval...');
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
      console.log(`   Code Snippet: ${context.codeSnippet.substring(0, 200)}...`);
      console.log(`   Context: ${context.context.substring(0, 100)}...`);
    });

    // Method 3: Using getImplementationContext
    console.log('\n🔍 Using getImplementationContext...');
    const implContext = await getImplementationContext('isTestRelated', semanticIndex);
    
    console.log(`\n📊 Implementation Context (${implContext.length} results):`);
    implContext.forEach((context, index) => {
      console.log(`\n${index + 1}. Implementation Details:`);
      console.log(`   Relevance Score: ${context.relevanceScore.toFixed(3)}`);
      console.log(`   File Path: ${context.metadata.filePath}`);
      console.log(`   Line Number: ${context.metadata.lineNumber || 'N/A'}`);
      console.log(`   Code Snippet: ${context.codeSnippet.substring(0, 200)}...`);
    });

    // Verify we found the function
    expect(symbols.length).toBeGreaterThan(0);
    expect(contextResult.primaryContext.length).toBeGreaterThan(0);
    expect(implContext.length).toBeGreaterThan(0);

    // Check if we found the actual isTestRelated function
    const foundFunction = symbols.find(s => s.name === 'isTestRelated');
    expect(foundFunction).toBeDefined();
    
    if (foundFunction) {
      console.log(`\n✅ Successfully found isTestRelated function:`);
      console.log(`   File: ${foundFunction.filePath}`);
      console.log(`   Lines: ${foundFunction.startLine}-${foundFunction.endLine}`);
      console.log(`   Type: ${foundFunction.type}`);
    }
  });

  it('should demonstrate semantic search for different function types', async () => {
    const testFunctions = [
      'calculateRelevance',
      'extractCodeSnippet', 
      'retrieveContext',
      'indexCodebase'
    ];

    for (const funcName of testFunctions) {
      console.log(`\n🔍 Searching for function: ${funcName}`);
      
      const symbols = findSymbols(funcName);
      console.log(`   Found ${symbols.length} symbols`);
      
      if (symbols.length > 0) {
        const symbol = symbols[0];
        console.log(`   📍 Location: ${symbol.filePath}:${symbol.startLine}-${symbol.endLine}`);
        console.log(`   📝 Type: ${symbol.type}`);
        console.log(`   📄 Signature: ${symbol.signature || 'N/A'}`);
      }

      // Also test context retrieval
      const query: ContextQuery = {
        query: funcName,
        contextType: 'implementation',
        maxResults: 3
      };

      const contextResult = await retrieveContext(query, semanticIndex);
      console.log(`   🎯 Context Results: ${contextResult.primaryContext.length} found`);
      
      if (contextResult.primaryContext.length > 0) {
        const context = contextResult.primaryContext[0];
        console.log(`   📊 Relevance: ${context.relevanceScore.toFixed(3)}`);
        console.log(`   📁 File: ${context.metadata.filePath}`);
      }
    }
  });

  it('should show database statistics', async () => {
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

    // Show some sample files
    console.log('\n📁 Sample Files:');
    const fileArray = Array.from(semanticIndex.files.values());
    fileArray.slice(0, 5).forEach((file, index) => {
      console.log(`   ${index + 1}. ${file.path} (${file.language}) - ${file.symbols.length} symbols`);
    });
  });
});
