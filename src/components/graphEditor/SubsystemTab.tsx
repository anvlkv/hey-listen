import { createMemo, untrack } from "solid-js";
import GraphEditor from "../GraphEditor";
import { ClearGraphButton, GraphFileButtons, GraphNotices } from "./GraphTabChrome";
import { useNsT } from "../../lib/i18nT";
import { graphFor, hasGraph } from "../../state/graph";
import {
  ensureSystem,
  parseSystemScope,
  subsystems,
  type SubsystemScope,
} from "../../state/subsystems";

/**
 * A subsystem tab (M40): the nested graph of one subsystem node (`subgraph`,
 * `feedback`, `oversample`, `resample`), edited exactly like the filter/synth graphs.
 *
 * The store is created from the owning node's `subgraph` on first open and mirrored
 * back into it on every edit, so the project file, DOT export and the core all see one
 * nested `GraphSpec`. Deleting the owning node closes this tab and drops the store.
 */
export default function SubsystemTab(props: { scope: SubsystemScope }) {
  const t = useNsT("graphs");
  // `GraphEditor` reads the store during render, so make it exist first. The scope
  // never changes for a mounted tab, so this is deliberately untracked.
  ensureSystem(untrack(() => props.scope));
  /** The owning node's nested spec, so a replaced graph re-runs `handle`. */
  const ownedSpec = () => {
    const ref = parseSystemScope(props.scope);
    if (!ref || !hasGraph(ref.parent)) return undefined;
    return graphFor(ref.parent).nodes.find((node) => node.id === ref.node)?.data.subgraph;
  };
  // A graph applied from this project's other window (or a project restore) replaces the
  // nested specs and drops their stores, so re-create this one from the owning node
  // instead of rendering a graph that no longer exists.
  const handle = createMemo(() => {
    ownedSpec();
    return hasGraph(props.scope) ? graphFor(props.scope) : ensureSystem(props.scope);
  });
  const nodes = () => handle().nodes.length;
  const links = () => handle().edges.length;
  const title = createMemo(() => {
    const system = subsystems().find((item) => item.scope === props.scope);
    const ref = parseSystemScope(props.scope);
    return system
      ? t("subsystem.title", { label: system.label })
      : t("subsystem.titleFallback", { node: ref?.node ?? "" });
  });

  return (
    <GraphEditor graph={props.scope}>
      <span class="graph-toolbar-title" data-testid="graph.subsystem.title">
        {title()}
      </span>
      <span class="graph-toolbar-hint" data-testid="graph.hint">
        {t("subsystem.hint", {
          nodeCount: t("subsystem.nodeCount", { count: nodes() }),
          linkCount: t("subsystem.linkCount", { count: links() }),
          parent: parseSystemScope(props.scope)?.parent ?? t("subsystem.parentFallback"),
        })}
      </span>
      <GraphNotices graph={props.scope} silent={t("chrome.silentSubsystem")} />
      <GraphFileButtons graph={props.scope} />
      <ClearGraphButton graph={props.scope} />
    </GraphEditor>
  );
}
