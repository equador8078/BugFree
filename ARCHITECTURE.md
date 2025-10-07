## Architecture Overview

This project provides automated API discovery, test generation, execution, and analysis for uploaded or connected codebases. The initial target is Express.js and Next.js (App Router) with a vertical slice focused on end-to-end functionality.

### Layers

- Parsers (`src/parsers/*`)
  - `BasicCodeParser`: scans filesystem, detects framework, identifies route files
  - `ExpressDetector`, `NextJSDetector`: framework-specific route extraction
  - `RequestSchemaInferrer`: infers request body shape heuristically

- Services (`src/services/*`)
  - `APIDiscoveryService`: aggregates routes from parsers
  - `TestScenarioGenerator`: produces happy-path and negative test cases
  - `TestRunnerService`: executes scenarios via HTTP
  - `PerformanceMonitor` (placeholder): performance metrics collection
  - `ReportGenerator` (placeholder): export reports

- Analyzers (`src/analyzers/*`)
  - `ResultAnalyzer`: aggregates test results, computes metrics
  - `IssuePrioritizer`: ranks issues by severity and impact

- Orchestrators (`src/orchestrators/*`)
  - `TestingOrchestrator`: coordinates end-to-end pipeline

- Agents (`src/agents/*`)
  - Future: AI-driven code analysis, fix suggestions, and migration comparison
  - `ApiTestingAgent`: executes an `ExecutionPlan` with auth/state/retry, performs direct HTTP tests

### Data Contracts (`src/types/index.ts`)
Defines core interfaces used across layers: project structure, endpoints, scenarios, results, reports.

### Initial Flow
1. Upload/connect codebase and derive its local `projectPath`
2. `TestingOrchestrator.executeFullAnalysisPipeline(projectPath, baseUrl)`
3. Discover endpoints → generate scenarios → build execution plan → Automated API Testing Agent runs → analyze → prioritize
4. Return a `FullReport` for display in the dashboard

### Next Steps
- Implement robust schema inference (AST parsing, validation library detection)
- Add Postman collection generation and external runner integration
- Persist runs in SQLite/Redis for history and queueing
- Add UI dashboard pages for progress and reports


