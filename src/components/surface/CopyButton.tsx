import { createSignal } from "solid-js";
import Button from "../Button";
import Icon from "../Icon";
import { copyText } from "../../state/mcpSettings";

/** A copy-to-clipboard button with a short "copied" confirmation. */
export default function CopyButton(props: {
  text: string;
  label: string;
  copiedLabel: string;
  testId?: string;
  disabled?: boolean;
}) {
  const [copied, setCopied] = createSignal(false);
  let timer: number | undefined;

  async function copy() {
    try {
      await copyText(props.text);
      setCopied(true);
      if (timer != null) clearTimeout(timer);
      timer = window.setTimeout(() => setCopied(false), 1400);
    } catch (err) {
      console.error("could not copy the config", err);
    }
  }

  return (
    <Button
      class="toolbar-btn icon-label"
      disabled={props.disabled}
      onClick={() => void copy()}
      data-testid={props.testId}
    >
      <Icon name={copied() ? "check" : "copy"} />
      {copied() ? props.copiedLabel : props.label}
    </Button>
  );
}
