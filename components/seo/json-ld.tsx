import type { SupportedLanguage } from "../../i18n/index.ts";
import { t } from "../../i18n/index.ts";
import { PAGE_SEO_CONFIG, type PageId, SITE_NAME, SITE_URL } from "../../constants/seo.ts";
import { getPrimaryEvents, buildCanonicalUrl } from "../../utils/seo.ts";
import { getContentDates } from "../../utils/content-dates.ts";
import { BUILD_DATE } from "../../constants/build.ts";

interface DocumentSchemaProps {
	lang: SupportedLanguage;
	path: string;
	title: string;
	description: string;
	article?: boolean;
}

export function buildDocumentJsonLd({ lang, path, title, description, article = true }: DocumentSchemaProps) {
	const url = buildCanonicalUrl(path, lang);
	const home = buildCanonicalUrl("/", lang);
	const dates = getContentDates(path);
	const graph: object[] = [
		{
			"@type": "WebSite",
			"@id": `${SITE_URL}/#website`,
			url: SITE_URL,
			name: SITE_NAME,
			inLanguage: ["hu", "en"],
			publisher: { "@id": `${SITE_URL}/#organization` },
		},
		{
			"@type": "Organization",
			"@id": `${SITE_URL}/#organization`,
			name: SITE_NAME,
			url: SITE_URL,
		},
		{
			"@type": path === "/rolunk" ? "AboutPage" : "WebPage",
			"@id": url,
			url,
			name: title,
			description,
			inLanguage: lang,
			isPartOf: { "@id": `${SITE_URL}/#website` },
			datePublished: dates?.publishedOn,
			dateModified: dates?.updatedOn,
		},
	];
	if (article) {
		graph.push({
			"@type": "Article",
			"@id": `${url}#article`,
			url,
			headline: title,
			description,
			inLanguage: lang,
			datePublished: dates?.publishedOn,
			dateModified: dates?.updatedOn,
			publisher: { "@id": `${SITE_URL}/#organization` },
			mainEntityOfPage: { "@id": url },
		});
	}
	if (url !== home) {
		graph.push({
			"@type": "BreadcrumbList",
			"@id": `${url}#breadcrumb`,
			itemListElement: [
				{ "@type": "ListItem", position: 1, name: t("site.title", lang), item: home },
				{ "@type": "ListItem", position: 2, name: title, item: url },
			],
		});
	}
	return { "@context": "https://schema.org", "@graph": graph };
}

export function buildJsonLd({ lang, pageId }: { lang: SupportedLanguage; pageId: PageId }) {
	const config = PAGE_SEO_CONFIG[pageId];
	const schema = buildDocumentJsonLd({
		lang,
		path: config.path,
		title: t(config.titleKey, lang),
		description: t(config.descriptionKey, lang),
		article: pageId !== "about",
	});
	if (pageId === "home") {
		schema["@graph"].push({
			"@type": "ItemList",
			"@id": `${buildCanonicalUrl("/", lang)}#idovonal`,
			itemListElement: getPrimaryEvents()
				.filter(([, event]) => event.date <= BUILD_DATE)
				.sort(([, a], [, b]) => b.date.getTime() - a.date.getTime() || (b.sortOrder ?? 0) - (a.sortOrder ?? 0))
				.map(([slug, event], index) => ({
					"@type": "ListItem",
					position: index + 1,
					item: {
						"@type": "CreativeWork",
						"@id": `${buildCanonicalUrl("/", lang)}#${slug}`,
						url: `${buildCanonicalUrl("/", lang)}#${slug}`,
						name: event.title[lang],
						description: event.summary?.[lang].replace(/<[^>]*>/g, ""),
						temporalCoverage: event.date.toISOString().split("T")[0],
						inLanguage: lang,
					},
				})),
		});
	}
	return schema;
}

export function JsonLd(props: { lang: SupportedLanguage; pageId: PageId }) {
	return (
		<script
			type="application/ld+json"
			dangerouslySetInnerHTML={{ __html: JSON.stringify(buildJsonLd(props)).replaceAll("<", "\\u003c") }}
		/>
	);
}
