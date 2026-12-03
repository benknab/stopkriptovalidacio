// Start with providers for which we have detailed restoration or withdrawal evidence.
// Dates describe publication of these pages, not a new availability check.
export const providerPages: Record<string, { statusEventSlug: string; publishedOn: string; updatedOn: string }> = {
	etoro: {
		statusEventSlug: "etoro-kriptoszolgaltatasok-ujrainditasa",
		publishedOn: "2026-10-26",
		updatedOn: "2026-10-26",
	},
	"bull-bitcoin": {
		statusEventSlug: "bull-bitcoin-magyarorszagi-elerhetoseg-megerositese",
		publishedOn: "2026-10-26",
		updatedOn: "2026-10-26",
	},
	coincash: { statusEventSlug: "coincash-visszateres-bejelentese", publishedOn: "2026-10-26", updatedOn: "2026-10-26" },
	revolut: {
		statusEventSlug: "revolut-kriptoszolgaltatasok-ujrainditasa",
		publishedOn: "2026-10-26",
		updatedOn: "2026-12-03",
	},
};
