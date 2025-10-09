import { indexCodebase } from "../semantic";
import { discoverAllEndpoints } from "../api";
import { generateTestScenarios, executeTests } from "../testing";
import { analyzeTestResults, prioritizeIssues } from "../analysis";
import { buildLLMContext } from "../llm";
import type { OrchestrationConfig, OrchestrationResult } from "./types";

export async function executeFullAnalysisPipeline(config: OrchestrationConfig): Promise<OrchestrationResult> {
  console.log('🚀 Starting full analysis pipeline...');
  
  // Phase 1: Semantic Code Indexing (like Cursor/Windsurf)
  console.log('📚 Building semantic code index...');
  const semanticIndex = await indexCodebase(config.projectPath);
  
  // Phase 2: API Discovery
  console.log('🔍 Discovering API endpoints...');
  const endpoints = await discoverAllEndpoints(semanticIndex);
  
  // Phase 3: Test Generation
  console.log('🧪 Generating test scenarios...');
  const allScenarios = endpoints.flatMap((e) => 
    generateTestScenarios(e.path, e.method)
  );
  
  // Phase 4: Test Execution
  console.log('⚡ Executing tests...');
  const results = await executeTests(
    allScenarios, 
    config.baseUrl, 
    config.auth, 
    config.retry
  );
  
  // Phase 5: Analysis
  console.log('📊 Analyzing results...');
  const analysis = analyzeTestResults(results);
  analysis.issues = prioritizeIssues(analysis.issues);
  
  // Phase 6: Build LLM Context (like Cursor/Windsurf)
  console.log('🧠 Building LLM context...');
  const llmContext = await buildLLMContext(endpoints, results, analysis.issues, semanticIndex);
  
  return {
    analysis,
    generatedAt: new Date().toISOString(),
    llmContext
  };
}

// New function for semantic code search (like Cursor's Cmd+K)
export async function searchCode(query: string, contextType: 'debugging' | 'testing' | 'implementation', semanticIndex: any): Promise<any> {
  const { retrieveContext } = await import("../semantic/context-retrieval");
  return await retrieveContext({
    query,
    contextType,
    maxResults: 10,
    includeCode: true,
    includeDocumentation: true
  }, semanticIndex);
}

// New function for getting related code (like Cursor's "Find References")
export async function getRelatedCode(symbolName: string, semanticIndex: any): Promise<any> {
  const { getRelatedCode: getRelatedCodeFunc } = await import("../semantic/context-retrieval");
  return await getRelatedCodeFunc(symbolName, semanticIndex);
}

// Legacy class wrapper for backward compatibility
export class TestingOrchestrator {
  async executeFullAnalysisPipeline(config: OrchestrationConfig): Promise<OrchestrationResult> {
    return executeFullAnalysisPipeline(config);
  }

  async searchCode(query: string, contextType: 'debugging' | 'testing' | 'implementation'): Promise<any> {
    throw new Error('searchCode requires semanticIndex parameter. Use the function directly.');
  }

  async getRelatedCode(symbolName: string): Promise<any> {
    throw new Error('getRelatedCode requires semanticIndex parameter. Use the function directly.');
  }
}

export default TestingOrchestrator;
