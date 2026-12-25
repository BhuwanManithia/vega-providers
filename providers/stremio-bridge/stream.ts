import { Stream, ProviderContext } from "../types";

export const getStream = async function ({
  link,
  type,
  signal,
  providerContext,
  isDownload,
}: {
  link: string;
  type: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
  isDownload?: boolean;
}): Promise<Stream[]> {
  const { axios, commonHeaders, kvStore } = providerContext;

  const rawUrls = ((await kvStore.get<string>("stremioUrls")) || "").trim();
  if (!rawUrls) {
    console.warn("Stremio Bridge: Koi Stremio URL settings mein configured nahi hai.");
    return [];
  }

  const urlList = rawUrls
    .split(/[\n,]+/)
    .map((u) => u.trim())
    .filter((u) => u.startsWith("http"));

  const stremioType = type === "series" ? "series" : "movie";
  const allStreams: Stream[] = [];

  for (const manifestUrl of urlList) {
    const baseUrl = manifestUrl.replace(/\/manifest\.json$/i, "").replace(/\/$/, "");
    const streamUrl = `${baseUrl}/stream/${stremioType}/${encodeURIComponent(link)}.json`;

    try {
      const res = await axios.get(streamUrl, {
        signal,
        headers: { ...commonHeaders, Accept: "application/json" },
      });

      const stremioStreams = res.data?.streams || [];
      for (const s of stremioStreams) {
        const streamLink = s.url || s.externalUrl;
        if (!streamLink) continue;

        let streamType = "mp4";
        if (streamLink.includes(".m3u8")) streamType = "m3u8";
        else if (streamLink.includes(".mkv")) streamType = "mkv";

        let quality = "Auto";
        const titleText = `${s.title || ""} ${s.name || ""} ${s.description || ""}`;
        const qMatch = titleText.match(/\b(2160p|1080p|720p|480p|360p)\b/i);
        if (qMatch) {
          quality = qMatch[1];
        } else if (s.behaviorHints?.videoSize) {
          const gb = s.behaviorHints.videoSize / (1024 * 1024 * 1024);
          quality = `${gb.toFixed(1)}GB`;
        }

        allStreams.push({
          server: s.name || "Stremio",
          link: streamLink,
          type: streamType,
          quality,
          headers: s.behaviorHints?.proxyHeaders?.request || undefined,
        });
      }
    } catch (e) {
      console.error(`Stremio Bridge fetch failed for ${baseUrl}:`, e);
    }
  }

  return allStreams;
};
