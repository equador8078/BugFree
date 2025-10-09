// Demo script to show semantic search functionality
const { findSymbols } = require('./src/lib/semantic');
const { retrieveContext } = require('./src/lib/semantic/context-retrieval');

async function demonstrateSemanticSearch() {
  console.log('🚀 Starting Semantic Search Demo...\n');
  
  try {
    // First, let's search for the isTestRelated function
    console.log('🔍 Searching for isTestRelated function...');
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
      console.log(`   Context: ${symbol.context ? symbol.context.substring(0, 100) + '...' : 'N/A'}`);
    });

    // Now let's use context retrieval
    console.log('\n🔍 Using context retrieval for isTestRelated...');
    const query = {
      query: 'isTestRelated',
      contextType: 'implementation',
      maxResults: 3
    };

    const contextResult = await retrieveContext(query, global.semanticIndex);
    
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

    // Show some other functions
    console.log('\n🔍 Searching for other functions...');
    const otherFunctions = ['calculateRelevance', 'extractCodeSnippet', 'retrieveContext'];
    
    for (const funcName of otherFunctions) {
      console.log(`\n📝 Searching for: ${funcName}`);
      const funcSymbols = findSymbols(funcName);
      console.log(`   Found ${funcSymbols.length} symbols`);
      
      if (funcSymbols.length > 0) {
        const symbol = funcSymbols[0];
        console.log(`   📍 Location: ${symbol.filePath}:${symbol.startLine}-${symbol.endLine}`);
        console.log(`   📝 Type: ${symbol.type}`);
        console.log(`   📄 Signature: ${symbol.signature || 'N/A'}`);
      }
    }

  } catch (error) {
    console.error('❌ Error during semantic search demo:', error.message);
  }
}

// Check if we're in a test environment
if (typeof global !== 'undefined' && global.semanticIndex) {
  demonstrateSemanticSearch();
} else {
  console.log('⚠️  This demo requires the semantic index to be initialized.');
  console.log('   Run this as part of a test to see the full functionality.');
}
