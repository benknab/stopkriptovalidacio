import type { JSX } from "react";
import { type Exchange, exchanges, type ExchangeSlug, type ExchangeStatus } from "../data/exchanges.ts";
import { type SupportedLanguage, t } from "../i18n/index.ts";
import { H2 } from "./h2.tsx";
import { providerPages } from "../data/provider-pages.ts";
import { getProviderEvents } from "../utils/provider-content.ts";
import { Link } from "./link.tsx";
import { TimelineSource } from "./timeline-section.tsx";
import { sources } from "../data/sources.ts";

const statusPriority: Record<ExchangeStatus, number> = {
	operating: 0,
	restricted: 1,
	closed: 2,
	uncertain: 3,
};

const statusColors: Record<ExchangeStatus, { border: string; badge: string }> = {
	operating: {
		border: "border-t-emerald-500",
		badge: "bg-emerald-100 text-emerald-700",
	},
	restricted: {
		border: "border-t-red-500",
		badge: "bg-red-100 text-red-700",
	},
	closed: {
		border: "border-t-slate-600",
		badge: "bg-slate-200 text-slate-700",
	},
	uncertain: {
		border: "border-t-amber-500",
		badge: "bg-amber-100 text-amber-700",
	},
};

const returnColors = {
	border: "border-t-emerald-500",
	badge: "bg-emerald-100 text-emerald-700",
} as const;

function getSortedExchanges(): Array<{ slug: ExchangeSlug; exchange: Exchange }> {
	const entries = Object.entries(exchanges) as Array<[ExchangeSlug, Exchange]>;

	return entries
		.filter(
			([, exchange]) =>
				exchange.status === "restricted" || exchange.status === "closed" || exchange.returnStatus !== undefined,
		)
		.map(([slug, exchange]) => ({ slug, exchange }))
		.sort((a, b) => {
			const returnDiff = Number(a.exchange.returnStatus === undefined) - Number(b.exchange.returnStatus === undefined);
			if (returnDiff !== 0) return returnDiff;

			const priorityDiff = statusPriority[a.exchange.status] - statusPriority[b.exchange.status];
			if (priorityDiff !== 0) return priorityDiff;
			return a.exchange.name.localeCompare(b.exchange.name);
		});
}

const sortedExchanges = getSortedExchanges();

interface ExchangeCardProps {
	slug: ExchangeSlug;
	exchange: Exchange;
	lang: SupportedLanguage;
}

function formatDate(date: Date, lang: SupportedLanguage): string {
	return date.toLocaleDateString(lang === "hu" ? "hu-HU" : "en-US", {
		year: "numeric",
		month: "long",
		day: "numeric",
		timeZone: "Europe/Budapest",
	});
}

function ExchangeCard({ slug, exchange, lang }: ExchangeCardProps): JSX.Element {
	const colors = exchange.returnStatus ? returnColors : statusColors[exchange.status];
	const evidence = getProviderEvents(slug)[0]?.[1];

	return (
		<div
			className={`bg-white rounded-xl border border-slate-200 border-t-4 ${colors.border} p-5 transition-transform duration-200 hover:-translate-y-1 hover:shadow-lg flex flex-col h-full`}
		>
			<div className="flex justify-between items-start gap-3 mb-2">
				<h3 className="font-semibold text-slate-900">{exchange.name}</h3>
				<div className="flex flex-wrap justify-end gap-1.5">
					{exchange.returnStatus ? (
						<span className={`text-xs font-medium px-2 py-1 rounded-full whitespace-nowrap ${colors.badge}`}>
							{t(`exchanges.return_status.${exchange.returnStatus}`, lang)}
						</span>
					) : (
						<span className={`text-xs font-medium px-2 py-1 rounded-full whitespace-nowrap ${colors.badge}`}>
							{t(`exchanges.status.${exchange.status}`, lang)}
						</span>
					)}
				</div>
			</div>
			<p className="text-sm text-slate-600 leading-relaxed mb-4">{t(`exchanges.${slug}.summary`, lang)}</p>
			{(exchange.leaveDate ||
				exchange.returnDate ||
				exchange.returnAnnouncementDate ||
				exchange.returnConfirmationDate) && (
				<div className="mt-auto space-y-1 text-xs font-medium">
					{exchange.leaveDate && (
						<p className="text-slate-500">
							{t("exchanges.left_on", lang)} {formatDate(exchange.leaveDate, lang)}
						</p>
					)}
					{exchange.returnDate && (
						<p className="text-emerald-700">
							{t("exchanges.returned_on", lang)} {formatDate(exchange.returnDate, lang)}
						</p>
					)}
					{exchange.returnAnnouncementDate && (
						<p className="text-emerald-700">
							{t("exchanges.return_announced_on", lang)} {formatDate(exchange.returnAnnouncementDate, lang)}
						</p>
					)}
					{exchange.returnConfirmationDate && (
						<p className="text-emerald-700">
							{t("exchanges.return_confirmed_on", lang)} {formatDate(exchange.returnConfirmationDate, lang)}
						</p>
					)}
				</div>
			)}
			{evidence && evidence.sourceSlugs.size > 0 && (
				<div className="mt-4 pt-3 border-t border-slate-200 space-y-2">
					<p className="text-xs font-semibold text-slate-600">{t("providers.evidence", lang)}</p>
					{[...evidence.sourceSlugs].map((sourceSlug) => (
						<div key={sourceSlug}>
							<TimelineSource slug={sourceSlug} source={sources[sourceSlug]} lang={lang} />
						</div>
					))}
				</div>
			)}
			{providerPages[slug] && (
				<div className="mt-4">
					<Link href={`/szolgaltatok/${slug}`} lang={lang}>
						{t("providers.details", lang, { name: exchange.name })}
					</Link>
				</div>
			)}
		</div>
	);
}

interface ExchangesSectionProps {
	lang: SupportedLanguage;
}

export function ExchangesSection({ lang }: ExchangesSectionProps): JSX.Element {
	return (
		<section id="tozsdek" className="bg-slate-50 py-16 sm:py-20">
			<div className="mx-auto max-w-6xl px-4 sm:px-6">
				<H2>{t("exchanges.title", lang)}</H2>
				<p className="mt-4 text-slate-600 text-center max-w-2xl mx-auto">{t("exchanges.description", lang)}</p>

				<div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
					{sortedExchanges.map(({ slug, exchange }) => (
						<ExchangeCard key={slug} slug={slug} exchange={exchange} lang={lang} />
					))}
				</div>
			</div>
		</section>
	);
}
