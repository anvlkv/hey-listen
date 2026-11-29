import { useAnalyzerT } from "../../lib/analyzerText";
import Icon from "../Icon";
import Tooltip from "../Tooltip";

/**
 * Zoom controls overlaid on an analyzer chart: zoom out, zoom in, fit, and a
 * readout of the visible range. Callbacks are supplied per chart (uPlot tabs pass
 * the [`createUplotZoom`](./uplotZoom.ts) handle; the spectrogram passes its own
 * view controller).
 */
export default function ZoomControls(props: {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  label: string;
}) {
  const t = useAnalyzerT();
  return (
    <div class="zoom-controls">
      <Tooltip label={t("menu.zoomOut")}>
        <button
          type="button"
          class="zoom-btn icon-btn"
          aria-label={t("menu.zoomOut")}
          onClick={() => props.onZoomOut()}
        >
          <Icon name="magnifying-glass-minus" />
        </button>
      </Tooltip>
      <Tooltip label={t("menu.zoomIn")}>
        <button
          type="button"
          class="zoom-btn icon-btn"
          aria-label={t("menu.zoomIn")}
          onClick={() => props.onZoomIn()}
        >
          <Icon name="magnifying-glass-plus" />
        </button>
      </Tooltip>
      <Tooltip label={t("menu.fit")}>
        <button
          type="button"
          class="zoom-btn icon-btn"
          aria-label={t("menu.fit")}
          onClick={() => props.onFit()}
        >
          <Icon name="expand" />
        </button>
      </Tooltip>
      <span class="zoom-readout">{props.label}</span>
    </div>
  );
}
