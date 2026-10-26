import { createFileRoute, notFound } from "@tanstack/react-router";
import { Layout } from "../../../components/layout.tsx";
import { Link } from "../../../components/link.tsx";
import { TimelineItem, TimelineSource } from "../../../components/timeline-section.tsx";
import { sources } from "../../../data/sources.ts";
import { usePagePath } from "../../../hooks/use-page-path.ts";
import { t } from "../../../i18n/index.ts";
import { getDocumentHead } from "../../../utils/page-head.ts";
import { getProviderContent } from "../../../utils/provider-content.ts";
import { formatDate } from "../../../utils/format-date.ts";

export const Route = createFileRoute("/{-$lang}/szolgaltatok/$slug")({
	beforeLoad: ({ params, context }) => {
		if (!getProviderContent(params.slug, context.lang)) throw notFound();
	},
	head: ({ params, matches }) => {
		const lang = matches[0].context.lang;
		const content = getProviderContent(params.slug, lang);
		return content ? getDocumentHead(lang, `/szolgaltatok/${params.slug}`, content.title, content.description) : {};
	},
	component: ProviderPage,
});

function ProviderPage() {
	const { slug } = Route.useParams();
	const { lang } = Route.useRouteContext();
	const currentPath = usePagePath();
	const content = getProviderContent(slug, lang)!;
	return (
		<Layout lang={lang} currentPath={currentPath}>
			<div className="max-w-3xl mx-auto">
				<Link href="/#tozsdek" lang={lang}>
					{t("providers.back", lang)}
				</Link>
				<h1 className="text-3xl sm:text-4xl font-bold tracking-tight mt-6 mb-6">{content.title}</h1>
				<p className="text-lg text-slate-700 leading-relaxed mb-6">{content.description}</p>
				<section className="border-l-4 border-brand bg-slate-50 p-6 mb-12" aria-labelledby="bizonyitek">
					<h2 id="bizonyitek" className="text-lg font-semibold mb-3">
						{t("providers.evidence", lang)}
					</h2>
					<p className="text-sm text-slate-600 mb-3">
						{t("providers.evidence_date", lang)}{" "}
						<time dateTime={content.statusEvent.date.toISOString().split("T")[0]}>
							{formatDate(content.statusEvent.date, lang)}
						</time>
					</p>
					<p className="text-sm text-slate-600 mb-4">{t("providers.evidence_note", lang)}</p>
					<ul className="space-y-3">
						{[...content.statusEvent.sourceSlugs].map((sourceSlug) => (
							<li key={sourceSlug}>
								<TimelineSource slug={sourceSlug} source={sources[sourceSlug]} lang={lang} />
							</li>
						))}
					</ul>
				</section>
				<section aria-labelledby="tortenet">
					<h2 id="tortenet" className="text-2xl font-bold mb-6">
						{t("providers.history", lang)}
					</h2>
					{content.history.map(([eventSlug, event]) => (
						<TimelineItem key={eventSlug} slug={eventSlug} event={event} lang={lang} />
					))}
				</section>
				<div className="mt-10">
					<Link href="/kriptovalidalas" lang={lang}>
						{t("crypto_validation.current_status", lang)}
					</Link>
				</div>
			</div>
		</Layout>
	);
}
