import type { Agent } from "@/lib/agents/core/Agent";

export const codeAnalysisAgentName = "CodeAnalysisAgent";

// Legacy class wrapper for backward compatibility
export class CodeAnalysisAgent implements Agent {
  readonly name = codeAnalysisAgentName;
}

export default CodeAnalysisAgent;


