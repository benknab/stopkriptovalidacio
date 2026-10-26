import { sources } from "../data/sources.ts";
import { localizePath } from "./localized-path.ts";
import { providerPages } from "../data/provider-pages.ts";

export const PUBLIC_PAGE_PATHS = ["/", "/kriptovalidalas", "/szavazas", "/rolunk", "/hatter"];
export const PROVIDER_PAGE_PATHS = Object.keys(providerPages).map((slug) => `/szolgaltatok/${slug}`);
export const FIRST_PARTY_SOURCE_PATHS = Object.entries(sources)
	.filter(([, source]) => !source.originalUrl && !source.internalUrl)
	.map(([slug]) => `/forras/${slug}`);
export const INDEXABLE_PAGE_PATHS = [...PUBLIC_PAGE_PATHS, ...FIRST_PARTY_SOURCE_PATHS, ...PROVIDER_PAGE_PATHS];
export const STATIC_PAGE_PATHS = INDEXABLE_PAGE_PATHS.flatMap((path) => [
	localizePath(path, "hu"),
	localizePath(path, "en"),
]);
