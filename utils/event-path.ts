import type { TimelineEvent } from "../data/types.ts";

export function getEventPath(slug: string, event: TimelineEvent): string {
	return `/${event.type === "tertiary" ? "?harmadlagos=true" : ""}#${slug}`;
}
