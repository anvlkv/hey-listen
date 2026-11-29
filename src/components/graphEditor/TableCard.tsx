import { rowCount, rowsOf } from "../../lib/graph/table";
import type { GraphScope } from "../../lib/graph";
import { useNsT } from "../../lib/i18nT";
import { tableScope } from "../../state/tables";
import { openTable } from "../../state/workbench";
import TableFigure from "./TableFigure";

const WIDTH = 120;
const HEIGHT = 36;

/**
 * A variadic-table node's card body: the figure its rows add up to (a cycle or a piano
 * roll), and a way into the node's table tab, where the rows are edited, imported and
 * exported.
 *
 * The rows themselves never render on the card — a table can be long, and the tab has
 * the room. Params (`freq`, `loop`) stay in the normal inline list above this.
 */
export default function TableCard(props: {
  scope: GraphScope;
  node: string;
  kind: string;
  rows: number[] | undefined;
}) {
  const t = useNsT("graphs");
  const rows = () => rowsOf(props.kind, props.rows);
  const count = () => rowCount(props.kind, rows());

  return (
    <div class="graph-table">
      <TableFigure
        kind={props.kind}
        rows={rows()}
        width={WIDTH}
        height={HEIGHT}
        testId="graph.table"
      />
      <button
        type="button"
        class="graph-node-open nodrag"
        data-testid="graph.table.open"
        title={t("table.openTitle")}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          openTable(tableScope(props.scope, props.node));
        }}
      >
        {t("table.open", { count: count() })}
      </button>
    </div>
  );
}
