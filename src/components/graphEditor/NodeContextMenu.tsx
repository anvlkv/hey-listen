import { Show } from "solid-js";

/** The node right-click reset menu shared by the audio and analysis graph editors. */
export default function NodeContextMenu(props: {
  menu: { id: string; x: number; y: number } | null;
  testId: string;
  label: string;
  onReset: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <Show when={props.menu}>
      {(current) => (
        <div
          class="graph-node-menu"
          role="menu"
          style={{ left: `${current().x}px`, top: `${current().y}px` }}
        >
          <button
            type="button"
            role="menuitem"
            class="graph-node-menu-item"
            data-testid={props.testId}
            onClick={() => {
              props.onReset(current().id);
              props.onClose();
            }}
          >
            {props.label}
          </button>
        </div>
      )}
    </Show>
  );
}
