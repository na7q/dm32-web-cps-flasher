// SPDX-License-Identifier: MIT

const UPSTREAM_RELEASE_ROOT = "https://raw.githubusercontent.com/donttellmeimcute/dm32-web-cps-flasher/main/";
export const NA7Q_PRESET = "na7q-pcpack";

export const firmwareVariant = (release) => release.variant || "full";
export const firmwareChoice = (release) => release.releaseSource === "na7q" ? NA7Q_PRESET : firmwareVariant(release);

export async function loadReleaseCatalog(root, fresh = false) {
	const sources = [
		{ releaseRoot: root, releaseSource: "na7q" },
		{ releaseRoot: UPSTREAM_RELEASE_ROOT, releaseSource: "upstream" },
	];
	const results = await Promise.allSettled(sources.map(async (source) => {
		const query = fresh ? `?check=${Date.now()}` : "";
		const res = await fetch(`${source.releaseRoot}data/releases.json${query}`, {
			cache: fresh || source.releaseSource === "upstream" ? "no-store" : "default",
			signal: AbortSignal.timeout(4500),
		});
		if (!res.ok) throw new Error(`releases.json: HTTP ${res.status}`);
		const { releases } = await res.json();
		if (!Array.isArray(releases)) throw new Error("Invalid firmware catalog");
		return releases.map((release) => ({ ...release, ...source }));
	}));
	const available = results.filter((result) => result.status === "fulfilled");
	if (!available.length) throw results[0].reason;
	return available.flatMap((result) => result.value);
}
