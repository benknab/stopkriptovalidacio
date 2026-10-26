import { sources } from "../data/sources.ts";
import { providerPages } from "../data/provider-pages.ts";
import { stripLanguagePrefix } from "./localized-path.ts";

export interface ContentDates {
	publishedOn?: string;
	updatedOn: string;
}

// Editorial dates, not event dates or deployment timestamps. Update these when
// the corresponding public content changes; a rebuild alone must not alter them.
const PAGE_CONTENT_DATES: Record<string, ContentDates> = {
	"/": { publishedOn: "2026-01-09", updatedOn: "2026-10-26" },
	"/kriptovalidalas": { publishedOn: "2026-01-11", updatedOn: "2026-10-26" },
	"/szavazas": { publishedOn: "2026-04-16", updatedOn: "2026-10-10" },
	"/rolunk": { publishedOn: "2026-01-09", updatedOn: "2026-10-26" },
	"/hatter": { publishedOn: "2026-10-26", updatedOn: "2026-10-26" },
};

export function getContentDates(path: string): ContentDates | undefined {
	const barePath = stripLanguagePrefix(path).split(/[?#]/)[0].replace(/\/+$/, "") || "/";
	if (barePath.startsWith("/szolgaltatok/")) return providerPages[barePath.slice("/szolgaltatok/".length)];
	if (barePath.startsWith("/forras/")) {
		const source = sources[barePath.slice("/forras/".length)];
		if (!source || source.originalUrl || source.internalUrl || !source.publishedOn) return;
		return { publishedOn: source.publishedOn, updatedOn: source.updatedOn ?? source.publishedOn };
	}
	return PAGE_CONTENT_DATES[barePath];
}
