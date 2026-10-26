import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { load, type CheerioAPI } from "cheerio";
import { SITE_NAME, SITE_URL } from "../constants/seo.ts";
import { t } from "../i18n/index.ts";
import { getPathLanguage } from "../utils/localized-path.ts";
import { getMarkdownPath } from "../utils/markdown-path.ts";
import { getContentDates } from "../utils/content-dates.ts";
import { STATIC_PAGE_PATHS } from "../utils/static-pages.ts";

function escapeMarkdown(text: string): string {
	return text.replace(/([\\`*_{}[\]<>#|])/g, "\\$1");
}

// Convert our own prerendered main content, never a second copy of the page's
// facts. This runs only at build time and shares the HTML's default filter state.
export function renderMarkdown(html: string, path: string): { title: string; description: string; content: string } {
	const $ = load(html);
	const canonical = `${SITE_URL}${path}`;
	if ($("link[rel=canonical]").attr("href") !== canonical || $("meta[name=robots]").attr("content") !== "index, follow")
		throw new Error(`Refusing to export noncanonical or nonindexable page: ${path}`);
	const main = $("main");
	const title = main.find("h1").first().text().trim();
	const description = $("meta[name=description]").attr("content") ?? "";
	const dates = getContentDates(path);
	if (!title || !dates) throw new Error(`Missing content metadata: ${path}`);
	main
		.find(
			"h1, script, style, nav, svg, img, button, label, input, select, textarea, [hidden], [aria-hidden=true], [data-content-updated]",
		)
		.remove();

	function render(node: ReturnType<CheerioAPI>[number]): string {
		if (node.type === "text") return escapeMarkdown(node.data.replace(/\s+/g, " "));
		if (!("tagName" in node)) return "";
		const element = $(node);
		const text = element.contents().toArray().map(render).join("");
		if (/^h[2-6]$/.test(node.tagName)) return `\n\n${"#".repeat(Number(node.tagName[1]))} ${text.trim()}\n\n`;
		switch (node.tagName) {
			case "a": {
				const href = element.attr("href");
				return href && text.trim() ? `[${text.trim()}](<${new URL(href, canonical).href}>)` : text;
			}
			case "br":
				return "\n";
			case "blockquote":
				return `\n\n${escapeMarkdown(element.text().trim())
					.split("\n")
					.map((line) => `> ${line}`)
					.join("\n")}\n\n`;
			case "pre":
				return `\n\n${element
					.text()
					.trim()
					.split("\n")
					.map((line) => `    ${line}`)
					.join("\n")}\n\n`;
			case "li":
				return `\n- ${text.trim()}\n`;
			case "b":
			case "strong":
				return text.trim() ? `**${text.trim()}**` : "";
			case "i":
			case "em":
				return text.trim() ? `*${text.trim()}*` : "";
			case "p":
			case "div":
			case "section":
			case "article":
			case "ul":
			case "ol":
			case "dl":
			case "dt":
			case "dd":
				return text.trim() ? `\n\n${text.trim()}\n\n` : "";
			default:
				return text;
		}
	}

	const lang = getPathLanguage(path);
	const body = main
		.contents()
		.toArray()
		.map(render)
		.join("")
		.replace(/[ \t]+\n/g, "\n")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
	return {
		title,
		description,
		content: `# ${escapeMarkdown(title)}\n\n> ${escapeMarkdown(description)}\n\n${t("markdown.canonical", lang)}: ${canonical}\n${t("common.page_updated", lang)} ${dates.updatedOn}\n\n${body}\n`,
	};
}

export async function exportMarkdown(outputDirectory: string): Promise<void> {
	const documents = [];
	const headerRules = [await readFile("static/_headers", "utf8")];
	for (const path of STATIC_PAGE_PATHS) {
		const html = await readFile(join(outputDirectory, path, "index.html"), "utf8");
		const document = renderMarkdown(html, path);
		const lang = getPathLanguage(path);
		const markdownPath = getMarkdownPath(path, lang);
		const destination = join(outputDirectory, markdownPath);
		await mkdir(dirname(destination), { recursive: true });
		await writeFile(destination, document.content);
		documents.push({ ...document, path, lang, markdownPath });
		headerRules.push(
			`${markdownPath}\n  Content-Type: text/markdown; charset=utf-8\n  X-Robots-Tag: noindex, follow\n  Link: <${SITE_URL}${path}>; rel="canonical"\n  Content-Location: ${SITE_URL}${path}\n  Cache-Control: public, max-age=3600\n`,
		);
	}
	const index = [`# ${SITE_NAME}`, `> ${t("site.description", "en")}`, t("seo.home.description", "en")];
	for (const lang of ["hu", "en"] as const) {
		index.push(`## ${lang === "hu" ? "Magyar" : "English"}`);
		index.push(
			documents
				.filter((document) => document.lang === lang)
				.map(
					(document) =>
						`- [${escapeMarkdown(document.title)}](<${SITE_URL}${document.markdownPath}>) (${getContentDates(document.path)!.updatedOn}): ${escapeMarkdown(document.description)}`,
				)
				.join("\n"),
		);
	}
	index.push(
		`## Machine-readable\n\n- [Full content](${SITE_URL}/llms-full.txt): All public pages in Hungarian and English\n- [Sitemap](${SITE_URL}/sitemap.xml): Canonical HTML URLs`,
	);
	await writeFile(join(outputDirectory, "llms.txt"), `${index.join("\n\n")}\n`);
	const full = `# ${SITE_NAME}\n\n${documents.map((document) => `---\n\n<!-- source: ${SITE_URL}${document.path} -->\n\n${document.content}`).join("\n")}`;
	if (full.length > 500_000)
		throw new Error("llms-full.txt exceeds 500,000 characters; split the export before publishing.");
	await writeFile(join(outputDirectory, "llms-full.txt"), full);
	for (const path of ["/llms.txt", "/llms-full.txt"])
		headerRules.push(
			`${path}\n  Content-Type: text/plain; charset=utf-8\n  X-Robots-Tag: noindex, follow\n  Cache-Control: public, max-age=3600\n`,
		);
	await writeFile(join(outputDirectory, "_headers"), headerRules.join("\n"));
}
