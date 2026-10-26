import { events } from "../data/events.ts";
import { exchanges } from "../data/exchanges.ts";
import { providerPages } from "../data/provider-pages.ts";
import { t, type SupportedLanguage } from "../i18n/index.ts";
import { BUILD_DATE } from "../constants/build.ts";

export function getProviderEvents(slug: string) {
	return Object.entries(events)
		.filter(([, event]) => event.type !== "telegram" && event.date <= BUILD_DATE && event.exchangeSlugs.has(slug))
		.sort(([, a], [, b]) => b.date.getTime() - a.date.getTime());
}

export function getProviderContent(slug: string, lang: SupportedLanguage) {
	if (!Object.hasOwn(providerPages, slug) || !Object.hasOwn(exchanges, slug)) return;
	const page = providerPages[slug];
	const exchange = exchanges[slug];
	if (!page || !exchange) return;
	const statusEvent = events[page.statusEventSlug];
	if (!statusEvent?.exchangeSlugs.has(slug) || !statusEvent.sourceSlugs.size)
		throw new Error(`Missing status evidence for provider: ${slug}`);
	const status = exchange.returnStatus
		? t(`exchanges.return_status.${exchange.returnStatus}`, lang)
		: t(`exchanges.status.${exchange.status}`, lang);
	return {
		exchange,
		statusEvent,
		title: t("providers.title", lang, { name: exchange.name }),
		description: t("providers.description", lang, {
			name: exchange.name,
			status,
			summary: t(`exchanges.${slug}.summary`, lang),
		}),
		history: getProviderEvents(slug),
	};
}
