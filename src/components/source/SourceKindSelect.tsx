import SelectTrigger, { type SelectOption } from "../SelectTrigger";
import { useNsT } from "../../lib/i18nT";
import { choice, recording, setChoice, setDeviceId, setTargetPid } from "../../state/capture";
import type { SourceChoice } from "../../state/capture";
import { SOURCE_KINDS } from "./kinds";

/** The source-kind picker, shared by the hero and the replace controls. */
export default function SourceKindSelect() {
  const t = useNsT("projects");
  const options = (): SelectOption<SourceChoice>[] =>
    SOURCE_KINDS.map((value) => ({ value, label: t(`kinds.${value}`) }));

  return (
    <SelectTrigger
      value={options().find((item) => item.value === choice())}
      onChange={(value) => {
        setChoice(value);
        // Selections are per-kind: a mic device id is not valid for system, etc.
        setDeviceId(null);
        setTargetPid(null);
      }}
      options={options()}
      placeholder={t("kinds.file")}
      testId="source.kind"
      disabled={recording()}
    />
  );
}
