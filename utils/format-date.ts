import type { SupportedLanguage } from "../i18n/index.ts";

export function formatDate(date: Date | string, lang: SupportedLanguage): string {
	return new Date(date).toLocaleDateString(lang === "hu" ? "hu-HU" : "en-US", {
		year: "numeric",
		month: "long",
		day: "numeric",
		timeZone: "Europe/Budapest",
	});
}
