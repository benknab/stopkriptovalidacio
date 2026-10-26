# Search visibility checks

Use the same bilingual questions in `data/search-queries.json` for each observation. The target paths are the pages
we want retrieved, not an assertion that they already rank. Keep the questions stable when comparing observations.

## Crawl and retrieval baseline

After a deployment, run:

```bash
pnpm audit:search > tmp/search-visibility.json
```

For a local production preview, pass `--origin http://127.0.0.1:8788` (or its actual origin).
The command checks all canonical HTML and Markdown pages, discovery files, and selected paths with search-crawler
user-agent strings. A nonzero exit means an HTTP/content/canonical check failed. It never deploys or submits URLs.

Review the reported `robots.txt`, including any Cloudflare-managed additions. Check Cloudflare Security Events for
actual crawler requests: a successful request with a crawler's user-agent string is not proof that its real IPs pass
bot rules or challenges. Brave's crawler has no distinct user-agent and depends on Googlebot crawlability.

## Brave results

With a Brave Search API key in `BRAVE_SEARCH_API_KEY`:

```bash
pnpm audit:search --brave > tmp/search-visibility-with-ranks.json
```

This makes eight search API requests and records the top 20 web results and exact site matches for each question.
It uses `country=ALL` (Hungary is not a supported country filter) and the query's `hu` or `en` search language.
API results are a reproducible retrieval sample, not necessarily identical to the Brave website's results.
An empty match list means “not observed in these results,” not “not indexed.” An API error is recorded separately.

For pages Brave already knows, its [submission form](https://search.brave.com/submit-url) requests a re-fetch.
It does not guarantee indexing or ranking. See the [crawler documentation](https://search.brave.com/help/brave-search-crawler)
and [API reference](https://api-dashboard.search.brave.com/api-reference/web/search/get).

## AI answers and citations

After substantive updates, and monthly thereafter, run the same questions in fresh web-enabled conversations.
Record the date, product/model, exact question, whether it searched, cited URLs and whether the answer reflects the
dated evidence. Keep separate observations for Hungarian and English. Repeat important questions to distinguish a
consistent pattern from a single answer.

Use a CSV with these columns in `tmp/` or your reporting system:

```csv
observed_at,query_id,product,model,web_search_used,cited_url,answer_accurate,notes
```

Check particularly that answers distinguish the August 7, 2026 repeal from the former rules, and a provider's
announced return from a confirmed restoration. For availability, compare the cited source date as well as its claim.
Do not infer that a missing citation is a crawl failure: distinguish access, retrieval/ranking, and answer selection.

## Referrals and external discovery

In the existing Umami dashboard, compare referral domains and entry pages for matching date windows. Track Brave,
Claude, ChatGPT and Perplexity referrals where those products send a referrer; direct traffic cannot reliably be
attributed to AI. Keep referral counts separate from crawler fetches and citation observations.

For recurring questions where other sources are cited, review those actual sources and improve the evidence on the
relevant page. Share useful original provider confirmations and regulatory records with relevant Hungarian finance
publications and communities, linking the specific canonical page. Record resulting coverage alongside the query
observations rather than treating submission or link count as a guaranteed ranking improvement.
