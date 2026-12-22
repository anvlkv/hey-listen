---
slug: 016-agent
locale: en
sourceCommit: 028fffc
status: source
---

# 016 — Work with the built-in agent

**In short.** The built-in agent is a collaborator inside the window: choose **Agent** on
the Toolbar's **AI** switch, configure a provider and model, and chat while the agent
opens tools, runs analyses, builds analysis graphs, and exports — inside a folder you
choose and nothing outside it.

![The Chat rail: a user request, a compact tool row, and the agent's answer](../assets/016-chat.png)

## Start a chat

1. Open **AI** in the Toolbar and pick **Agent** in the switch (**Off** · **MCP** ·
   **Agent**). The popover now shows the agent settings.
2. Pick a **Provider**, choose a **Model** (or type a model id when the provider has no
   listing), and **Save** an API key. The key goes to Stronghold and is never shown again;
   the status line says whether one is saved.
3. Choose a **Workspace** folder. It is the agent's sandbox: every file it reads or writes
   must resolve inside it, and until one is chosen, file tools refuse.
4. Open **Chat** in the activity bar. Type a request and press `Enter` (`Shift+Enter` for
   a newline). The agent streams its reasoning, runs tools as compact rows, and answers
   in the transcript.
5. Check what it did: a tool row expands to its arguments and result, an analysis result
   renders through the same chart the app uses, and the header shows the context still
   left. Use the back arrow in front of the chat title to reach **History**, where each
   past conversation names its project.

![The AI popover in Agent mode: provider, model, key, workspace, and co-op](../assets/016-settings.png)

![History: past conversations, each naming its project](../assets/016-history.png)

## Advanced — options and keys

| Control | Does |
| --- | --- |
| **Model** (composer) | Switch the model for the next turn without leaving the chat. |
| **Thinking** (composer) | Set the reasoning effort the model supports — **Off**, **Low**, **Medium**, **High**, or the extra levels a model offers. |
| **Stop** | Ends the run and any tool still computing. Queued messages are sent once the run ends. |
| **Send while running** | Your message is appended and queued; it is sent when the current run finishes. You can keep typing meanwhile. |
| **Context** | Remaining token budget for the conversation, shown in compact counts (`1.5k`, `1.5m`). |
| **Workspace** | The one folder the agent may touch. Change it in the AI popover. |
| **Co-op (MCP)** | Exposes a one-tool MCP endpoint (`delegate_task`) beside the main server; see below. |
| **Follow this window** | Off runs silently: tools change the project without moving the view. |

The agent uses the same tool surface as the MCP server, including the **analysis graph**
and **Rhai** nodes: it can build a graph, run it, and read each result. Its tool results
are decimated with the point-of-interest mode by default, so peaks, valleys, transitions
and the richest and dullest frames survive a large result.

## With an agent

An external client can hand a task to this built-in agent through **co-op mode**. Toggle
**Co-op mode** in the Agent settings; the popover shows the endpoint (default port
`47101`) and a copyable client config. The endpoint serves exactly one tool:

```text
delegate_task { task: "Find the loop and compare it with reference.heyl",
                project: "song", workingDirectory: "/abs/projects" }
```

- `project` is a window label or display name (default: the focused project).
- `workingDirectory` is the sandbox root for that run (default: the configured
  workspace); it overrides the workspace for this call only.
- The call creates a fresh session, runs the same loop, and waits for the outcome. The
  caller gets a compact result — `sessionId`, `status`, a final `output` capped in length,
  `usage`, and the resolved project and directory — not the whole transcript.
- The run remains observable in the app: it streams into **Chat** and lands in
  **History** under a new session, and **Stop** cancels it like any other run.

Attach an external MCP client through the bridge:

```sh
heylisten-mcp --coop
```

The full MCP surface the agent drives is the agent reference: [Driving the analysis
engine](audio-analysis/SKILL.md), [MCP server](audio-analysis/mcp.md), and [Analysis
graphs](audio-analysis/analysis-graphs.md).

## From the command line

The built-in agent lives in the app, so its loop has no CLI entry; a script delegates to
it through the co-op endpoint (`heylisten-mcp --coop`) or uses the batch engine directly:

```sh
hey-listen-cli analyze song.heyl -t spectrum --summary
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
```

## Where it fits

The switch and rails are part of [the window](001_shell.md); what the agent measures is
[the analyzers](005_analyzers.md) and [analysis graphs](014_analysis-graphs.md). For a
worked case it can run end to end, see [Advanced analysis](015_advanced_analysis.md).

Back to [the manual index](README.md)
