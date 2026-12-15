import { defaultLocale, normaliseLocale, type AppLocale } from "./locales";
import de from "./ui/de.json";
import en from "./ui/en.json";
import es from "./ui/es.json";
import fr from "./ui/fr.json";
import ja from "./ui/ja.json";
import ko from "./ui/ko.json";
import ptBR from "./ui/pt-BR.json";
import ru from "./ui/ru.json";
import zhCN from "./ui/zh-CN.json";

/**
 * The landing's UI copy (M44.D).
 *
 * Every per-locale dictionary is flat and has exactly the English keys: `UiKey` is
 * `keyof typeof ui.en`, and `ui` is typed `Record<AppLocale, Record<UiKey, string>>`, so a
 * missing or extra key is a type error before the parity check runs. `tl()` normalises the
 * requested locale, so a system tag such as `zh-Hans` resolves too.
 */
export type UiKey = keyof typeof en;

export const ui: Record<AppLocale, Record<UiKey, string>> = {
  en,
  ja,
  de,
  "zh-CN": zhCN,
  es,
  fr,
  "pt-BR": ptBR,
  ko,
  ru,
};

/** Translate one UI key, substituting `{name}` placeholders. Never returns a raw key. */
export function tl(
  locale: string | null | undefined,
  key: UiKey,
  vars?: Record<string, string | number>,
): string {
  const dict = ui[normaliseLocale(locale)];
  let text = dict[key];
  if (!text) text = ui[defaultLocale][key];
  if (!vars) return text;
  for (const [name, value] of Object.entries(vars)) {
    text = text.split(`{${name}}`).join(String(value));
  }
  return text;
}
