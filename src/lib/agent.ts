import type { AgentProvider } from "../bindings/AgentProvider";

/**
 * Agent picker data (M49.F): provider display names and the ordered provider list.
 * Brand names are data here, not translated copy.
 */
export const AGENT_PROVIDERS: readonly AgentProvider[] = [
  "openai",
  "anthropic",
  "gemini",
  "ollama",
  "openai-compatible",
];

const PROVIDER_LABELS: Record<AgentProvider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  gemini: "Gemini",
  ollama: "Ollama",
  "openai-compatible": "OpenAI-compatible",
};

/** The display name for a provider id. */
export function providerLabel(provider: AgentProvider): string {
  return PROVIDER_LABELS[provider];
}
