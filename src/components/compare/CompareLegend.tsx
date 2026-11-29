import ChartLegend, { type ChartLegendEntry } from "../analyzer/chartLegend";
import { chartTheme } from "../../state/themes";
import { useNsT } from "../../lib/i18nT";
import { compareSideColor } from "./palette";

/**
 * The legend every compare chart shares (M23 Phase 3).
 *
 * It names the two sides in the same colours the header chip and the plotted series use
 * (`compareSideColor`), plus the Δ mark when the view draws one. A view that has
 * something extra to say passes it as the trailing `note` (the chart review's
 * convention, see [`ChartLegend`](../analyzer/chartLegend.tsx)).
 */
export default function CompareLegend(props: {
  /** Whether the view draws a Δ layer (line / heatmap / pairing). */
  delta?: boolean;
  /** The sides' project names. */
  aLabel?: string;
  bLabel?: string;
  note?: string;
}) {
  const t = useNsT("compare");
  const entries = (): ChartLegendEntry[] => {
    const rows: ChartLegendEntry[] = [
      {
        label: t("legend.a", { name: props.aLabel ?? t("legend.thisProject") }),
        color: compareSideColor(0),
      },
      {
        label: t("legend.b", { name: props.bLabel ?? t("legend.reference") }),
        color: compareSideColor(1),
      },
    ];
    if (props.delta) {
      rows.push({ label: t("legend.delta"), color: chartTheme().compareDelta, kind: "dashed" });
    }
    return rows;
  };

  return <ChartLegend entries={entries()} note={props.note} />;
}
