import { buildCanonicalUrl, buildHreflangUrls } from "./seo.ts";
import { INDEXABLE_PAGE_PATHS } from "./static-pages.ts";
import { getContentDates } from "./content-dates.ts";

const LANGUAGES = ["hu", "en"] as const;

export function buildSitemap(): string {
	const urls = INDEXABLE_PAGE_PATHS.flatMap((path) =>
		LANGUAGES.map((lang) => {
			const dates = getContentDates(path);
			const alternates = buildHreflangUrls(path)
				.map(({ lang, url }) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${url}" />`)
				.join("\n");
			return `  <url>
    <loc>${buildCanonicalUrl(path, lang)}</loc>
${dates ? `    <lastmod>${dates.updatedOn}</lastmod>\n` : ""}${alternates}
  </url>`;
		}),
	);
	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>\n`;
}
