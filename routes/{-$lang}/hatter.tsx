import { createFileRoute } from "@tanstack/react-router";
import { Layout } from "../../components/layout.tsx";
import { Link } from "../../components/link.tsx";
import { TimelineItem } from "../../components/timeline-section.tsx";
import { events } from "../../data/events.ts";
import { BUILD_DATE } from "../../constants/build.ts";
import { usePagePath } from "../../hooks/use-page-path.ts";
import { t } from "../../i18n/index.ts";
import { getDocumentHead } from "../../utils/page-head.ts";

const backgroundEvents = Object.entries(events)
	.filter(([, event]) => event.type === "tertiary" && event.date <= BUILD_DATE)
	.sort(([, a], [, b]) => b.date.getTime() - a.date.getTime());

export const Route = createFileRoute("/{-$lang}/hatter")({
	head: ({ matches }) => {
		const lang = matches[0].context.lang;
		return getDocumentHead(lang, "/hatter", t("background.title", lang), t("background.description", lang));
	},
	component: BackgroundPage,
});

function BackgroundPage() {
	const { lang } = Route.useRouteContext();
	const currentPath = usePagePath();
	return (
		<Layout lang={lang} currentPath={currentPath}>
			<div className="max-w-3xl mx-auto">
				<h1 className="text-3xl font-bold tracking-tight mb-6">{t("background.title", lang)}</h1>
				<p className="text-lg text-slate-600 leading-relaxed mb-8">{t("background.description", lang)}</p>
				<h2 className="text-xl font-semibold mb-6">{t("nav.timeline", lang)}</h2>
				{backgroundEvents.map(([slug, event]) => (
					<TimelineItem key={slug} slug={slug} event={event} lang={lang} />
				))}
				<div className="mt-8">
					<Link href="/#idovonal" lang={lang}>
						{t("source.back_to_timeline", lang)}
					</Link>
				</div>
			</div>
		</Layout>
	);
}
