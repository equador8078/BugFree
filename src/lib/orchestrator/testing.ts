import { SemanticCodeIndexer } from "../semantic";
import { APIDiscoveryService } from "../api";
import { TestScenarioGenerator, ApiTestingAgent } from "../testing";
import { ResultAnalyzer, IssuePrioritizer } from "../analysis";
import { LLMContextBuilder } from "../llm";
import type { OrchestrationConfig, OrchestrationResult } from "./types";

export class TestingOrchestrator {
  private semanticIndexer = new SemanticCodeIndexer();
  private apiDiscovery = new APIDiscoveryService();
  private scenarioGenerator = new TestScenarioGenerator();
  private testingAgent = new ApiTestingAgent();
  private resultAnalyzer = new ResultAnalyzer();
  private issuePrioritizer = new IssuePrioritizer();
  private contextBuilder?: LLMContextBuilder;

  async executeFullAnalysisPipeline(config: OrchestrationConfig): Promise<OrchestrationResult> {
    console.log('🚀 Starting full analysis pipeline...');
    
    // Phase 1: Semantic Code Indexing (like Cursor/Windsurf)
    console.log('📚 Building semantic code index...');
    const semanticIndex = await this.semanticIndexer.indexCodebase(config.projectPath);
    this.contextBuilder = new LLMContextBuilder(semanticIndex);
    
    // Phase 2: API Discovery
    console.log('🔍 Discovering API endpoints...');
    const endpoints = await this.apiDiscovery.discoverAllEndpoints(semanticIndex);
    
    // Phase 3: Test Generation
    console.log('🧪 Generating test scenarios...');
    const allScenarios = endpoints.flatMap((e) => 
      this.scenarioGenerator.generateTestScenarios(e.path, e.method)
    );
    
    // Phase 4: Test Execution
    console.log('⚡ Executing tests...');
    const results = await this.testingAgent.execute(
      allScenarios, 
      config.baseUrl, 
      config.auth, 
      config.retry
    );
    
    // Phase 5: Analysis
    console.log('📊 Analyzing results...');
    const analysis = this.resultAnalyzer.analyzeTestResults(results);
    analysis.issues = this.issuePrioritizer.prioritizeIssues(analysis.issues);
    
    // Phase 6: Build LLM Context (like Cursor/Windsurf)
    console.log('🧠 Building LLM context...');
    const llmContext = await this.buildLLMContext(endpoints, results, analysis.issues, semanticIndex);
    
    return {
      analysis,
      generatedAt: new Date().toISOString(),
      llmContext
    };
  }

  private async buildLLMContext(
    endpoints: any[],
    testResults: any[],
    issues: any[],
    semanticIndex: any
  ): Promise<any> {
    if (!this.contextBuilder) {
      throw new Error('Context builder not initialized');
    }

    return await this.contextBuilder.buildContext(endpoints, testResults, issues, semanticIndex);
  }

  // New method for semantic code search (like Cursor's Cmd+K)
  async searchCode(query: string, contextType: 'debugging' | 'testing' | 'implementation' = 'general'): Promise<any> {
    if (!this.contextBuilder) {
      throw new Error('Semantic indexer not initialized');
    }

    const contextRetrieval = (this.contextBuilder as any).contextRetrieval;
    return await contextRetrieval.retrieveContext({
      query,
      contextType,
      maxResults: 10,
      includeCode: true,
      includeDocumentation: true
    });
  }

  // New method for getting related code (like Cursor's "Find References")
  async getRelatedCode(symbolName: string): Promise<any> {
    if (!this.contextBuilder) {
      throw new Error('Semantic indexer not initialized');
    }

    const contextRetrieval = (this.contextBuilder as any).contextRetrieval;
    return await contextRetrieval.getRelatedCode(symbolName);
  }
}

export default TestingOrchestrator;
