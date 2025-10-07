import APIDiscoveryService from "@/lib/services/APIDiscoveryService";
import TestScenarioGenerator from "@/lib/services/TestScenarioGenerator";
import TestRunnerService from "@/lib/services/TestRunnerService";
import ResultAnalyzer from "@/lib/analyzers/ResultAnalyzer";
import IssuePrioritizer from "@/lib/analyzers/IssuePrioritizer";
import type { ExecutionPlan, FullReport } from "@/lib/types";
import ApiTestingAgent from "@/lib/agents/specialist/ApiTestingAgent";

export class TestingOrchestrator {
  private discovery = new APIDiscoveryService();
  private scenarios = new TestScenarioGenerator();
  private runner = new TestRunnerService();
  private analyzer = new ResultAnalyzer();
  private prioritizer = new IssuePrioritizer();
  private testingAgent = new ApiTestingAgent();

  async executeFullAnalysisPipeline(projectPath: string, baseUrl: string): Promise<FullReport> {
    const endpoints = await this.discovery.discoverAllEndpoints(projectPath);
    const allScenarios = endpoints.flatMap((e) => this.scenarios.generateTestScenarios(e));
    const plan: ExecutionPlan = {
      items: allScenarios.map((scenario) => ({ scenario })),
      concurrency: 4,
      auth: { scheme: "none" },
      retry: { maxAttempts: 2, backoffMs: 200 },
    };
    const results = await this.testingAgent.execute(plan, baseUrl);
    const analysis = this.analyzer.analyzeTestResults(results);
    analysis.issues = this.prioritizer.prioritizeIssues(analysis.issues);
    return {
      analysis,
      generatedAt: new Date().toISOString(),
    };
  }
}

export default TestingOrchestrator;


