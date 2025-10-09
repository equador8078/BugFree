import type { Agent } from "@/lib/agents/core/Agent";

export const fixSuggestionAgentName = "FixSuggestionAgent";

// Legacy class wrapper for backward compatibility
export class FixSuggestionAgent implements Agent {
  readonly name = fixSuggestionAgentName;
}

export default FixSuggestionAgent;


