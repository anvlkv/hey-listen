import { createSignal } from "solid-js";
import { errorMessage, invoke } from "../../lib/ipc";
import type { AgentConfig } from "../../bindings/AgentConfig";
import type { AgentModels } from "../../bindings/AgentModels";
import type { AgentProvider } from "../../bindings/AgentProvider";

/**
 * Agent configuration, API-key presence, and model discovery (M49.F).
 *
 * The Rust core owns the persisted config (`agent-settings.json`) and the Stronghold
 * vault: keys are write-only over IPC (only "has a key" is ever returned), so this
 * module never holds a key after saving it.
 */

export const [agentConfig, setAgentConfig] = createSignal<AgentConfig | null>(null);
/** The last config command's error, for the settings panel. */
export const [agentConfigError, setAgentConfigError] = createSignal<string | null>(null);
/** Provider → whether a saved key exists. */
export const [agentKeys, setAgentKeys] = createSignal<Partial<Record<AgentProvider, boolean>>>({});
export const [agentModels, setAgentModels] = createSignal<AgentModels | null>(null);
export const [agentModelsLoading, setAgentModelsLoading] = createSignal(false);
export const [agentModelsError, setAgentModelsError] = createSignal<string | null>(null);

/** Read the persisted config (and whether its provider has a key). */
export async function refreshAgentConfig(): Promise<AgentConfig | null> {
  try {
    const config = await invoke<AgentConfig>("get_agent_config");
    setAgentConfig(config);
    setAgentConfigError(null);
    await refreshAgentKey(config.provider);
    return config;
  } catch (err) {
    setAgentConfigError(errorMessage(err));
    return null;
  }
}

/** Merge a patch into the config, persist it, and return the normalized value. */
export async function updateAgentConfig(patch: Partial<AgentConfig>): Promise<AgentConfig | null> {
  const current = agentConfig() ?? (await refreshAgentConfig());
  if (!current) return null;
  try {
    const next = await invoke<AgentConfig>("set_agent_config", {
      config: { ...current, ...patch },
    });
    setAgentConfig(next);
    setAgentConfigError(null);
    if (patch.provider !== undefined && patch.provider !== current.provider) {
      resetAgentModels();
      await refreshAgentKey(patch.provider);
    }
    return next;
  } catch (err) {
    setAgentConfigError(errorMessage(err));
    return null;
  }
}

/** Whether `provider` has a saved key in the vault. */
export async function refreshAgentKey(provider: AgentProvider): Promise<boolean> {
  try {
    const present = await invoke<boolean>("agent_has_key", { provider });
    setAgentKeys((keys) => ({ ...keys, [provider]: present }));
    return present;
  } catch (err) {
    console.error("could not check the agent key", err);
    return false;
  }
}

/** Save a key (write-only: never kept in frontend state) and refresh its presence. */
export async function saveAgentKey(provider: AgentProvider, key: string): Promise<void> {
  await invoke<void>("set_agent_key", { provider, key });
  await refreshAgentKey(provider);
}

/** Remove a provider's saved key. */
export async function clearAgentKey(provider: AgentProvider): Promise<void> {
  await invoke<void>("clear_agent_key", { provider });
  await refreshAgentKey(provider);
}

/** Forget the fetched model list (provider changed). */
export function resetAgentModels(): void {
  setAgentModels(null);
  setAgentModelsError(null);
}

/** Fetch the provider's model list (or the manual-entry fallback). */
export async function loadAgentModels(): Promise<void> {
  const config = agentConfig();
  if (!config) return;
  setAgentModelsLoading(true);
  setAgentModelsError(null);
  try {
    const models = await invoke<AgentModels>("list_agent_models", {
      provider: config.provider,
      baseUrl: config.baseUrl,
    });
    setAgentModels(models);
  } catch (err) {
    setAgentModelsError(errorMessage(err));
  } finally {
    setAgentModelsLoading(false);
  }
}
