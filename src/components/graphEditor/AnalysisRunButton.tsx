import Button from "../Button";
import Tooltip from "../Tooltip";
import { useNsT } from "../../lib/i18nT";
import { runAnalysisGraphAndShow, visualizerLoading } from "../../state/analysisViz";

/**
 * The analysis graph's Run action, shared by the graph editor tab and the Rhai code
 * tab so running from either place behaves identically (results stored, console filled,
 * charts left closed until a result entry is opened).
 */
export default function AnalysisRunButton(props: { testId?: string }) {
  const t = useNsT("graphs");
  return (
    <Tooltip label={t("analysis.runHint")}>
      <Button
        class="graph-btn analysis-run"
        data-testid={props.testId ?? "analysis.run"}
        disabled={visualizerLoading()}
        onClick={() => void runAnalysisGraphAndShow()}
      >
        {visualizerLoading() ? t("analysis.running") : t("analysis.run")}
      </Button>
    </Tooltip>
  );
}
