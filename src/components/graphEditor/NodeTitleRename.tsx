import { createSignal, Show } from "solid-js";

/**
 * A node title that opens an inline rename field on double-click (Enter/blur commits,
 * Escape cancels), shared by the audio graph's subsystem nodes and the analysis graph's
 * visualizer result nodes. The commit handler owns where the name lives.
 */
export default function NodeTitleRename(props: {
  title: string;
  renameable: boolean;
  /** The tooltip while not renamable (the kind's hint). */
  hint: string | undefined;
  /** The tooltip explaining that double-click renames. */
  renameHint: string;
  inputTestId: string;
  onCommit: (name: string) => void;
}) {
  const [editing, setEditing] = createSignal(false);
  const [draft, setDraft] = createSignal("");

  function startRename(event: MouseEvent) {
    if (!props.renameable) return;
    event.stopPropagation();
    setDraft(props.title);
    setEditing(true);
  }

  function commit() {
    if (!editing()) return;
    setEditing(false);
    props.onCommit(draft().trim());
  }

  return (
    <Show
      when={editing()}
      fallback={
        <div
          class="graph-node-title"
          classList={{ "graph-node-title-renamable": props.renameable }}
          title={props.renameable ? props.renameHint : props.hint}
          onDblClick={startRename}
        >
          {props.title}
        </div>
      }
    >
      <input
        class="graph-node-title-input nodrag"
        data-testid={props.inputTestId}
        value={draft()}
        // `autofocus` only applies to markup present at parse time, so focus the
        // freshly inserted field ourselves and preselect the old name.
        ref={(node) => queueMicrotask(() => node.select())}
        onPointerDown={(event) => event.stopPropagation()}
        onInput={(event) => setDraft(event.currentTarget.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
          if (event.key === "Escape") {
            event.stopPropagation();
            setEditing(false);
          }
        }}
      />
    </Show>
  );
}
