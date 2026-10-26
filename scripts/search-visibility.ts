import { setTimeout } from "node:timers/promises";
import { load } from "cheerio";
import { z } from "zod";
import queries from "../data/search-queries.json" with { type: "json" };
import { SITE_URL } from "../constants/seo.ts";
import { STATIC_PAGE_PATHS } from "../utils/static-pages.ts";
import { getMarkdownPath } from "../utils/markdown-path.ts";
import { getPathLanguage } from "../utils/localized-path.ts";

const args = process.argv.slice(2);
if (args.includes("--help")) {
	console.log(`Usage: pnpm audit:search [--origin URL] [--brave]

Checks public HTML, Markdown and discovery files without JavaScript.
--origin URL  Test a preview origin instead of ${SITE_URL}
--brave       Query the Brave Search API (requires BRAVE_SEARCH_API_KEY;
              uses one API request per query in data/search-queries.json).

Writes a dated JSON report to stdout. Redirect it to tmp/search-visibility.json.
User-agent probes are not proof of access from a verified crawler IP.
Missing top-20 results do not prove that a page is absent from the index.`);
	process.exit(0);
}

let origin = SITE_URL;
let brave = false;
for (let index = 0; index < args.length; index++) {
	if (args[index] === "--brave") brave = true;
	else if (args[index] === "--origin" && args[index + 1]) origin = args[++index];
	else throw new Error(`Unknown or incomplete option: ${args[index]}. Use --help.`);
}
const originUrl = new URL(origin);
if (
	!["http:", "https:"].includes(originUrl.protocol) ||
	originUrl.username ||
	originUrl.password ||
	originUrl.pathname !== "/" ||
	originUrl.search ||
	originUrl.hash
)
	throw new Error("--origin must be an HTTP(S) origin without credentials, path, query or fragment.");
origin = originUrl.origin;
const braveToken = process.env.BRAVE_SEARCH_API_KEY;
if (brave && !braveToken) throw new Error("--brave requires BRAVE_SEARCH_API_KEY.");

async function request(path: string, userAgent = "StopKriptovalidacioSearchAudit/1.0") {
	return fetch(`${origin}${path}`, {
		headers: { "user-agent": userAgent, accept: "*/*" },
		signal: AbortSignal.timeout(15000),
		redirect: "manual",
	});
}

async function checkPage(path: string, userAgent?: string) {
	try {
		const response = await request(path, userAgent);
		const $ = load(await response.text());
		const robots = $("meta[name=robots]").attr("content") ?? "";
		const robotsHeader = response.headers.get("x-robots-tag") ?? "";
		const canonical = $("link[rel=canonical]").attr("href");
		const contentPresent = $("main h1").length === 1;
		return {
			path,
			userAgent: userAgent ?? "audit",
			status: response.status,
			canonical,
			robots,
			robotsHeader,
			contentPresent,
			ok:
				response.status === 200 &&
				contentPresent &&
				canonical === `${SITE_URL}${path}` &&
				!/\b(noindex|none)\b/i.test(`${robots},${robotsHeader}`),
		};
	} catch (error) {
		return { path, userAgent: userAgent ?? "audit", ok: false, error: String(error) };
	}
}

async function checkAsset(path: string, expectedType: string, canonicalPath?: string) {
	try {
		const response = await request(path);
		const content = await response.text();
		const contentType = response.headers.get("content-type") ?? "";
		const canonicalHeader = response.headers.get("link") ?? "";
		return {
			path,
			status: response.status,
			contentType,
			ok:
				response.status === 200 &&
				contentType.includes(expectedType) &&
				content.length > 0 &&
				(!canonicalPath ||
					(content.startsWith("# ") && canonicalHeader.includes(`<${SITE_URL}${canonicalPath}>; rel="canonical"`))),
			...(path === "/robots.txt" ? { content } : {}),
		};
	} catch (error) {
		return { path, ok: false, error: String(error) };
	}
}

const pages = [];
const markdown = [];
for (const path of STATIC_PAGE_PATHS) {
	pages.push(await checkPage(path));
	markdown.push(await checkAsset(getMarkdownPath(path, getPathLanguage(path)), "text/markdown", path));
}
const discovery = [];
for (const [path, type] of [
	["/robots.txt", "text/plain"],
	["/sitemap.xml", "application/xml"],
	["/llms.txt", "text/plain"],
	["/llms-full.txt", "text/plain"],
])
	discovery.push(await checkAsset(path, type));

const userAgentProbes = [];
for (const userAgent of ["Googlebot", "Claude-SearchBot", "OAI-SearchBot"]) {
	for (const path of ["/", "/en/", "/kriptovalidalas/", "/szolgaltatok/etoro/"])
		userAgentProbes.push(await checkPage(path, userAgent));
}

const braveResponseSchema = z.object({
	web: z.object({ results: z.array(z.object({ title: z.string(), url: z.url() })) }).optional(),
});
const rankings = [];
if (brave) {
	for (const [index, query] of queries.entries()) {
		if (index > 0) await setTimeout(1100);
		try {
			const url = new URL("https://api.search.brave.com/res/v1/web/search");
			url.search = new URLSearchParams({
				q: query.query,
				search_lang: query.lang,
				country: "ALL",
				count: "20",
				spellcheck: "false",
			}).toString();
			const response = await fetch(url, {
				headers: { "X-Subscription-Token": braveToken! },
				signal: AbortSignal.timeout(15000),
			});
			if (!response.ok) throw new Error(`Brave API returned HTTP ${response.status}`);
			const result = braveResponseSchema.parse(await response.json());
			const topResults = (result.web?.results ?? []).map((entry, position) => ({ rank: position + 1, ...entry }));
			rankings.push({
				...query,
				status: "observed",
				matches: topResults.filter((entry) => new URL(entry.url).hostname === new URL(SITE_URL).hostname),
				topResults,
			});
		} catch (error) {
			rankings.push({ ...query, status: "error", error: String(error) });
		}
	}
}

console.log(
	JSON.stringify(
		{
			checkedAt: new Date().toISOString(),
			origin,
			note: "User-agent probes do not test verified crawler IPs. Inspect robots.txt and Cloudflare bot/WAF logs separately. Rankings are Brave API observations, not evidence of AI citations or a complete index inventory.",
			pages,
			markdown,
			discovery,
			userAgentProbes,
			brave: { status: brave ? "requested" : "not_requested", country: "ALL", rankings },
			queries,
		},
		null,
		2,
	),
);
if (
	[...pages, ...markdown, ...discovery, ...userAgentProbes].some((check) => !check.ok) ||
	rankings.some((result) => result.status === "error")
)
	process.exitCode = 1;
