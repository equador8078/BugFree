export interface OrchestrationConfig {
  projectPath: string;
  baseUrl: string;
  concurrency?: number;
  auth?: any;
  retry?: any;
}

export interface OrchestrationResult {
  analysis: any;
  generatedAt: string;
  llmContext: any;
}
