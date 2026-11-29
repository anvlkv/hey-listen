import Readout from "../analyzer/Readout";
import { useNsT } from "../../lib/i18nT";

/** The `mean`/`maxAbs` pair every compare family's readout row starts with. */
export interface DeltaStats {
  mean: number | null;
  maxAbs: number | null;
}

/**
 * The two readouts every compare family shows above its own fields: the Δ mean and the
 * largest absolute Δ. One component keeps the labels and the empty dash identical.
 */
export default function CompareDeltaReadouts(props: {
  stats: DeltaStats | null;
  format: (value: number | null) => string;
}) {
  const t = useNsT("compare");
  return (
    <>
      <Readout label={t("series.deltaMean")} value={props.format(props.stats?.mean ?? null)} />
      <Readout label={t("series.maxAbs")} value={props.format(props.stats?.maxAbs ?? null)} />
    </>
  );
}
