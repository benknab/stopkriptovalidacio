import { localizePath } from "./localized-path.ts";
import type { SupportedLanguage } from "../i18n/index.ts";

export function getMarkdownPath(path: string, lang: SupportedLanguage): string {
	const localized = localizePath(path.split(/[?#]/)[0], lang);
	return localized === "/" || localized === "/en/" ? `${localized}index.md` : `${localized.slice(0, -1)}.md`;
}
