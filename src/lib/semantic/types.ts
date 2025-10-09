export interface CodeSymbol {
  id: string;
  name: string;
  type: 'function' | 'class' | 'interface' | 'variable' | 'import' | 'export' | 'route' | 'middleware';
  filePath: string;
  startLine: number;
  endLine: number;
  signature?: string;
  documentation?: string;
  dependencies: string[];
  references: string[];
  context: string;
  embedding?: number[];
}

export interface CodeFile {
  id: string;
  path: string;
  content: string;
  language: string;
  symbols: string[]; // Array of symbol IDs
  imports: string[];
  exports: string[];
  dependencies: string[];
  lastModified: Date;
  embedding?: number[];
}

export interface SemanticIndex {
  files: Map<string, CodeFile>;
  symbols: Map<string, CodeSymbol>;
  embeddings: Map<string, number[]>;
  dependencyGraph: Map<string, string[]>;
  reverseDependencies: Map<string, string[]>;
}

export interface ContextQuery {
  query: string;
  contextType: 'debugging' | 'testing' | 'analysis' | 'implementation' | 'general';
  maxResults?: number;
  includeCode?: boolean;
  includeDocumentation?: boolean;
  fileScope?: string[];
}

export interface RetrievedContext {
  relevanceScore: number;
  symbol?: CodeSymbol;
  file?: CodeFile;
  codeSnippet: string;
  context: string;
  metadata: {
    type: 'symbol' | 'file' | 'route' | 'error' | 'test';
    filePath: string;
    lineNumber?: number;
    functionName?: string;
  };
}

export interface SmartContext {
  primaryContext: RetrievedContext[];
  relatedContext: RetrievedContext[];
  debuggingContext: RetrievedContext[];
  testingContext: RetrievedContext[];
  implementationContext: RetrievedContext[];
  summary: {
    totalResults: number;
    coverage: number;
    confidence: number;
  };
}
