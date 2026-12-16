import { For } from "solid-js";
import { Panel } from "@dschz/solid-flow";
import { AXIS_ORDER, FAMILY_ORDER, axisDash, familyColor } from "../../lib/analysisGraph";
import { chartTheme } from "../../state/themes";

/**
 * The analysis edge-visual legend (E.5): a compact projection of the same two maps the
 * edges use — color for `Family`, dash pattern for `Axis`.
 */
export default function AnalysisEdgeLegend() {
  const theme = () => chartTheme();
  return (
    <Panel position="bottom-left" class="analysis-edge-legend">
      <div class="analysis-legend-row">
        <span class="analysis-legend-label">Family</span>
        <For each={FAMILY_ORDER}>
          {(family) => (
            <span class="analysis-legend-item">
              <span
                class="analysis-legend-swatch"
                style={{ "background-color": familyColor(family, theme()) }}
              />
              {family}
            </span>
          )}
        </For>
      </div>
      <div class="analysis-legend-row">
        <span class="analysis-legend-label">Axis</span>
        <For each={AXIS_ORDER}>
          {(axis) => (
            <span class="analysis-legend-item">
              <svg
                class="analysis-legend-line"
                viewBox="0 0 24 6"
                width="24"
                height="6"
                aria-hidden="true"
              >
                <line
                  x1="0"
                  y1="3"
                  x2="24"
                  y2="3"
                  style={{ stroke: theme().axis, "stroke-dasharray": axisDash(axis) }}
                />
              </svg>
              {axis}
            </span>
          )}
        </For>
      </div>
    </Panel>
  );
}
