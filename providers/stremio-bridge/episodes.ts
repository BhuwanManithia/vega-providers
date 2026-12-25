import { EpisodeLink, ProviderContext } from "../types";

const CINEMETA_BASE = "https://v3-cinemeta.strem.io";

export const getEpisodes = async function ({
  url,
  providerContext,
}: {
  url: string;
  providerContext: ProviderContext;
}): Promise<EpisodeLink[]> {
  const { axios, commonHeaders } = providerContext;

  let seriesId = url.trim();
  if (seriesId.startsWith("series|")) seriesId = seriesId.replace("series|", "");
  if (seriesId.includes(":")) seriesId = seriesId.split(":")[0];

  try {
    const metaUrl = `${CINEMETA_BASE}/meta/series/${encodeURIComponent(seriesId)}.json`;
    const res = await axios.get(metaUrl, { headers: { ...commonHeaders }, timeout: 10000 });

    const videos = res.data?.meta?.videos;
    if (Array.isArray(videos) && videos.length > 0) {
      return videos.map((v: any) => {
        const season = v.season ?? 1;
        const episode = v.episode ?? 1;
        const epTitle = v.title || v.name || `Episode ${episode}`;
        return {
          title: `S${season} E${episode} - ${epTitle}`,
          link: v.id || `${seriesId}:${season}:${episode}`,
          description: v.overview || undefined,
          image: v.thumbnail || undefined,
        };
      });
    }

    return [{ title: "S1 E1", link: `${seriesId}:1:1`, description: "Episode 1" }];
  } catch (e) {
    console.error("getEpisodes error:", e);
    return [{ title: "S1 E1", link: `${seriesId}:1:1`, description: "Episode 1" }];
  }
};