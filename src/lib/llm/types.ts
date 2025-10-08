import type { CodeSymbol, CodeFile, RetrievedContext } from "../semantic/types";
import type { TestResult, AnalysisIssue } from "../analysis/types";

export interface LLMContext {
  projectOverview: {
    framework: string;
    totalEndpoints: number;
    techStack: string[];
    architecture: string;
    totalSymbols: number;
    totalFiles: number;
    complexity: 'low' | 'medium' | 'high';
  };
  endpointDetails: EndpointContext[];
  testResults: TestResult[];
  issues: AnalysisIssue[];
  semanticContext: {
    symbols: CodeSymbol[];
    files: CodeFile[];
    dependencies: Map<string, string[]>;
    coverage: number;
  };
  debuggingContext: {
    errorPatterns: string[];
    commonFailures: string[];
    performanceBottlenecks: string[];
    errorHandlers: RetrievedContext[];
    relatedCode: RetrievedContext[];
  };
  testingContext: {
    testableEndpoints: RetrievedContext[];
    testScenarios: RetrievedContext[];
    mockData: RetrievedContext[];
  };
  implementationContext: {
    routeHandlers: RetrievedContext[];
    middleware: RetrievedContext[];
    utilities: RetrievedContext[];
  };
  recommendations: {
    testing: string[];
    debugging: string[];
    optimization: string[];
    refactoring: string[];
  };
}

export interface EndpointContext {
  endpoint: string;
  method: string;
  implementation: {
    filePath: string;
    startLine: number;
    endLine: number;
    functionName?: string;
    codeSnippet: string;
    parameters: string[];
    dependencies: string[];
  };
  framework: {
    type: string;
    patterns: string[];
    conventions: string[];
  };
  context: {
    authentication: any;
    validation: any;
    errorHandling: any;
    database: string[];
    externalAPIs: string[];
  };
  testing: {
    scenarios: string[];
    testability: 'high' | 'medium' | 'low';
    complexity: 'simple' | 'moderate' | 'complex';
  };
}
