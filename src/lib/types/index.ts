// Re-export all types from modular structure
export type * from "../semantic/types";
export type * from "../api/types";
export type * from "../testing/types";
export type * from "../analysis/types";
export type * from "../llm/types";
export type * from "../orchestrator/types";

// Legacy types for backward compatibility
export type Framework =
  | "nextjs"
  | "express"
  | "vue"
  | "nuxt"
  | "sveltekit"
  | "remix"
  | "angular"
  | "unknown";

export interface RouteFile {
  absolutePath: string;
  relativePath: string;
  type: string;
  methods: string[];
  isDynamic: boolean;
  framework: Framework;
}

export interface ProjectStructure {
  rootPath: string;
  framework: Framework;
  routeFiles: RouteFile[];
  metadata?: {
    packageManager: string;
    hasTypescript: boolean;
    frameworkVersion: string;
  };
}

export interface PostmanCollection {
  info: { name: string; schema?: string };
  item: unknown[];
}

export interface Codebase {
  name: string;
  path: string;
}

export interface MigrationReport {
  differences: string[];
  regressions: any[];
}

export interface CodeAnalysis {
  patterns: string[];
  antipatterns: string[];
}

export interface FixSuggestion {
  title: string;
  description: string;
  diff?: string;
}

export interface Progress {
  percent: number;
  logs: string[];
}