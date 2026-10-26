import { expect, test } from "vite-plus/test";
import { renderMarkdown } from "../scripts/markdown-export.ts";
import { getMarkdownPath } from "../utils/markdown-path.ts";

test("Markdown preserves evidence and absolute localized links while dropping application controls", () => {
	const html = `<html><head><link rel="canonical" href="https://stopkriptovalidacio.hu/en/kriptovalidalas/">
<meta name="robots" content="index, follow"><meta name="description" content="History &amp; current status"></head>
<body><nav>Navigation only</nav><main><h1>Crypto [validation]</h1>
<h2>Sources</h2><p>Ended on <time datetime="2026-08-07">August 7, 2026</time>.</p>
<a href="/en/forras/etoro-email-visszateres/">Original [email]</a>
<a href="#sources">This section</a><a href="https://example.com/a(b)">External</a>
<blockquote>First line\n\nSecond line</blockquote><script>tracking()</script>
<label>Filter<input type="checkbox"></label><select><option>Private option</option></select>
<div hidden>Hidden detail</div><p aria-hidden="true">Decorative text</p></main></body></html>`;
	const { content } = renderMarkdown(html, "/en/kriptovalidalas/");
	expect(content).toContain("# Crypto \\[validation\\]");
	expect(content).toContain("Ended on August 7, 2026.");
	expect(content).toContain(
		"[Original \\[email\\]](<https://stopkriptovalidacio.hu/en/forras/etoro-email-visszateres/>)",
	);
	expect(content).toContain("(<https://stopkriptovalidacio.hu/en/kriptovalidalas/#sources>)");
	expect(content).toContain("(<https://example.com/a(b)>)");
	expect(content).toContain("> First line\n>\n> Second line");
	for (const excluded of [
		"Navigation only",
		"tracking()",
		"Filter",
		"Private option",
		"Hidden detail",
		"Decorative text",
	])
		expect(content).not.toContain(excluded);
	expect(() => renderMarkdown(html.replace("index, follow", "noindex, follow"), "/en/kriptovalidalas/")).toThrow();
});

test("Markdown paths keep Hungarian routes and the English prefix while discarding filter queries", () => {
	expect(getMarkdownPath("/", "hu")).toBe("/index.md");
	expect(getMarkdownPath("/en/", "en")).toBe("/en/index.md");
	expect(getMarkdownPath("/szolgaltatok/etoro/", "en")).toBe("/en/szolgaltatok/etoro.md");
	expect(getMarkdownPath("/en/szavazas/?megye=Budapest", "en")).toBe("/en/szavazas.md");
});
