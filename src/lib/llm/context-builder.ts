import type { LLMContext, EndpointContext } from "./types";
import type { SemanticIndex, RetrievedContext } from "../semantic/types";
import type { TestResult, AnalysisIssue } from "../analysis/types";
import type { APIEndpoint } from "../api/types";
import { ContextRetrievalSystem } from "../semantic/context-retrieval";

export async function buildLLMContext(
  endpoints: APIEndpoint[],
  testResults: TestResult[],
  issues: AnalysisIssue[],
  semanticIndex: SemanticIndex
): Promise<LLMContext> {
  const contextRetrieval = new ContextRetrievalSystem(semanticIndex);
  const endpointDetails = await buildEndpointContexts(endpoints);
  
  // Build semantic context
  const semanticContext = await buildSemanticContext(semanticIndex);
  
  // Build specialized contexts
  const debuggingContext = await buildAdvancedDebuggingContext(testResults, issues, contextRetrieval);
  const testingContext = await buildAdvancedTestingContext(endpoints, contextRetrieval);
  const implementationContext = await buildAdvancedImplementationContext(endpoints, contextRetrieval);
  
  return {
    projectOverview: buildProjectOverview(endpoints, semanticIndex),
    endpointDetails,
    testResults,
    issues,
    semanticContext,
    debuggingContext,
    testingContext,
    implementationContext,
    recommendations: buildRecommendations(endpoints, testResults, issues)
  };
}

async function buildEndpointContexts(endpoints: APIEndpoint[]): Promise<EndpointContext[]> {
  return endpoints.map(endpoint => ({
    endpoint: endpoint.path,
    method: endpoint.method,
    implementation: {
      filePath: endpoint.filePath,
      startLine: 0, // Will be filled by semantic index
      endLine: 0,
      functionName: endpoint.handlerName,
      codeSnippet: `// ${endpoint.method} ${endpoint.path}`,
      parameters: Object.keys(endpoint.params || {}),
      dependencies: []
    },
    framework: {
      type: 'nextjs', // Will be detected from semantic index
      patterns: ['App Router', 'API Routes'],
      conventions: ['File-based routing', 'Server-side rendering']
    },
    context: {
      authentication: { type: 'none', middleware: [], config: {} },
      validation: { schemas: [], libraries: [] },
      errorHandling: { patterns: [], customErrors: [] },
      database: [],
      externalAPIs: []
    },
    testing: {
      scenarios: [`Happy path ${endpoint.method} ${endpoint.path}`],
      testability: 'high' as const,
      complexity: 'simple' as const
    }
  }));
}

function buildProjectOverview(endpoints: APIEndpoint[], semanticIndex: SemanticIndex): LLMContext['projectOverview'] {
  return {
    framework: 'nextjs',
    totalEndpoints: endpoints.length,
    techStack: ['next', 'react', 'typescript'],
    architecture: 'Full-stack application',
    totalSymbols: semanticIndex.symbols.size,
    totalFiles: semanticIndex.files.size,
    complexity: assessProjectComplexity(semanticIndex)
  };
}

async function buildSemanticContext(semanticIndex: SemanticIndex): Promise<LLMContext['semanticContext']> {
  const symbols = Array.from(semanticIndex.symbols.values());
  const files = Array.from(semanticIndex.files.values());
  
  return {
    symbols: symbols.slice(0, 50),
    files: files.slice(0, 20),
    dependencies: semanticIndex.dependencyGraph,
    coverage: calculateSemanticCoverage(semanticIndex)
  };
}

async function buildAdvancedDebuggingContext(testResults: TestResult[], issues: AnalysisIssue[], contextRetrieval: ContextRetrievalSystem): Promise<LLMContext['debuggingContext']> {
  const failedTests = testResults.filter(r => r.status === 'fail');
  const errorPatterns = [...new Set(failedTests.map(t => t.errorMessage).filter(Boolean))] as string[];
  
  const errorHandlers: RetrievedContext[] = [];
  const relatedCode: RetrievedContext[] = [];
  
  for (const error of errorPatterns) {
    if (error) {
      const errorContext = await contextRetrieval.getDebuggingContext(error);
      errorHandlers.push(...errorContext);
    }
  }
  
  for (const failedTest of failedTests) {
    const related = await contextRetrieval.getImplementationContext(failedTest.endpoint);
    relatedCode.push(...related);
  }

  return {
    errorPatterns,
    commonFailures: identifyCommonFailures(failedTests),
    performanceBottlenecks: identifyPerformanceBottlenecks(testResults),
    errorHandlers: errorHandlers.slice(0, 10),
    relatedCode: relatedCode.slice(0, 10)
  };
}

async function buildAdvancedTestingContext(endpoints: APIEndpoint[], contextRetrieval: ContextRetrievalSystem): Promise<LLMContext['testingContext']> {
  const testableEndpoints: RetrievedContext[] = [];
  const testScenarios: RetrievedContext[] = [];
  const mockData: RetrievedContext[] = [];
  
  for (const endpoint of endpoints) {
    const testingContext = await contextRetrieval.getTestingContext(endpoint.path, endpoint.method);
    testableEndpoints.push(...testingContext);
    
    const scenarioContext = await contextRetrieval.retrieveContext({
      query: `test scenario ${endpoint.path}`,
      contextType: 'testing',
      maxResults: 3
    });
    testScenarios.push(...scenarioContext.primaryContext);
  }

  return {
    testableEndpoints: testableEndpoints.slice(0, 15),
    testScenarios: testScenarios.slice(0, 10),
    mockData: mockData.slice(0, 10)
  };
}

async function buildAdvancedImplementationContext(endpoints: APIEndpoint[], contextRetrieval: ContextRetrievalSystem): Promise<LLMContext['implementationContext']> {
  const routeHandlers: RetrievedContext[] = [];
  const middleware: RetrievedContext[] = [];
  const utilities: RetrievedContext[] = [];
  
  for (const endpoint of endpoints) {
    const implContext = await contextRetrieval.getImplementationContext(endpoint.path);
    routeHandlers.push(...implContext);
    
    const middlewareContext = await contextRetrieval.retrieveContext({
      query: `middleware ${endpoint.path}`,
      contextType: 'implementation',
      maxResults: 3
    });
    middleware.push(...middlewareContext.primaryContext);
  }

  return {
    routeHandlers: routeHandlers.slice(0, 15),
    middleware: middleware.slice(0, 10),
    utilities: utilities.slice(0, 10)
  };
}

function assessProjectComplexity(semanticIndex: SemanticIndex): 'low' | 'medium' | 'high' {
  const totalSymbols = semanticIndex.symbols.size;
  const totalFiles = semanticIndex.files.size;
  const avgSymbolsPerFile = totalSymbols / totalFiles;
  
  let complexity = 0;
  complexity += totalFiles > 50 ? 2 : totalFiles > 20 ? 1 : 0;
  complexity += totalSymbols > 200 ? 2 : totalSymbols > 100 ? 1 : 0;
  complexity += avgSymbolsPerFile > 10 ? 2 : avgSymbolsPerFile > 5 ? 1 : 0;
  
  if (complexity >= 4) return 'high';
  if (complexity >= 2) return 'medium';
  return 'low';
}

function calculateSemanticCoverage(semanticIndex: SemanticIndex): number {
  const totalFiles = semanticIndex.files.size;
  const filesWithSymbols = Array.from(semanticIndex.files.values()).filter(f => f.symbols.length > 0).length;
  return filesWithSymbols / totalFiles;
}

function identifyCommonFailures(failedTests: TestResult[]): string[] {
  const failures: string[] = [];
  const statusCodes = failedTests.map(t => t.httpStatus).filter(Boolean);
  const commonStatusCodes = getMostCommon(statusCodes);
  
  if (commonStatusCodes.includes(500)) {
    failures.push('Internal server errors - check error handling and database connections');
  }
  if (commonStatusCodes.includes(401)) {
    failures.push('Authentication failures - verify auth middleware and tokens');
  }
  if (commonStatusCodes.includes(400)) {
    failures.push('Bad request errors - check input validation and request schemas');
  }
  if (commonStatusCodes.includes(404)) {
    failures.push('Not found errors - verify route definitions and file paths');
  }
  
  return failures;
}

function identifyPerformanceBottlenecks(testResults: TestResult[]): string[] {
  const bottlenecks: string[] = [];
  
  const slowTests = testResults.filter(t => (t.durationMs || 0) > 1000);
  if (slowTests.length > 0) {
    bottlenecks.push('Slow response times detected - consider database optimization and caching');
  }
  
  const verySlowTests = testResults.filter(t => (t.durationMs || 0) > 5000);
  if (verySlowTests.length > 0) {
    bottlenecks.push('Very slow endpoints detected - investigate database queries and external API calls');
  }
  
  return bottlenecks;
}

function buildRecommendations(endpoints: APIEndpoint[], testResults: TestResult[], issues: AnalysisIssue[]): LLMContext['recommendations'] {
  return {
    testing: generateTestingRecommendations(endpoints, testResults),
    debugging: generateDebuggingRecommendations(issues, testResults),
    optimization: generateOptimizationRecommendations(endpoints, testResults),
    refactoring: generateRefactoringRecommendations(endpoints, issues)
  };
}

function generateTestingRecommendations(endpoints: APIEndpoint[], testResults: TestResult[]): string[] {
  const recommendations: string[] = [];
  
  const untestedEndpoints = endpoints.filter(e => 
    !testResults.some(t => t.endpoint === e.path)
  );
  
  if (untestedEndpoints.length > 0) {
    recommendations.push(`Add tests for ${untestedEndpoints.length} untested endpoints`);
  }
  
  return recommendations;
}

function generateDebuggingRecommendations(issues: AnalysisIssue[], testResults: TestResult[]): string[] {
  const recommendations: string[] = [];
  
  const criticalIssues = issues.filter(i => i.severity === 'critical');
  if (criticalIssues.length > 0) {
    recommendations.push(`Address ${criticalIssues.length} critical issues immediately`);
  }
  
  const failedTests = testResults.filter(t => t.status === 'fail');
  if (failedTests.length > 0) {
    recommendations.push('Add comprehensive error logging to failed endpoints');
  }
  
  return recommendations;
}

function generateOptimizationRecommendations(endpoints: APIEndpoint[], testResults: TestResult[]): string[] {
  const recommendations: string[] = [];
  
  const slowEndpoints = testResults.filter(t => (t.durationMs || 0) > 1000);
  if (slowEndpoints.length > 0) {
    recommendations.push('Implement caching for slow endpoints');
  }
  
  return recommendations;
}

function generateRefactoringRecommendations(endpoints: APIEndpoint[], issues: AnalysisIssue[]): string[] {
  const recommendations: string[] = [];
  
  const complexEndpoints = endpoints.filter(e => e.middlewares && e.middlewares.length > 3);
  if (complexEndpoints.length > 0) {
    recommendations.push('Consider breaking down complex endpoints into smaller services');
  }
  
  return recommendations;
}

function getMostCommon<T>(array: T[]): T[] {
  const counts = new Map<T, number>();
  array.forEach(item => {
    counts.set(item, (counts.get(item) || 0) + 1);
  });
  
  const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  return sorted.slice(0, 3).map(([item]) => item);
}

// Legacy class wrapper for backward compatibility
export class LLMContextBuilder {
  private contextRetrieval: ContextRetrievalSystem;

  constructor(semanticIndex: SemanticIndex) {
    this.contextRetrieval = new ContextRetrievalSystem(semanticIndex);
  }

  async buildContext(
    endpoints: APIEndpoint[],
    testResults: TestResult[],
    issues: AnalysisIssue[],
    semanticIndex: SemanticIndex
  ): Promise<LLMContext> {
    return buildLLMContext(endpoints, testResults, issues, semanticIndex);
  }
}

export default LLMContextBuilder;
