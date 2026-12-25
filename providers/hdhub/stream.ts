import { Stream, ProviderContext } from "../types";

const BASE =
  "https://hdhub.thevolecitor.qzz.io/eyJ0b3Jib3giOiJ1bnNldCIsInF1YWxpdGllcyI6IjIxNjBwLDEwODBwLDcyMHAiLCJzb3J0IjoiZGVzYyJ9";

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
  const { axios, commonHeaders } = providerContext;

  let stremioType = type === "tv" ? "series" : type;
  if (!stremioType) stremioType = "movie";

  let id = link.trim();
  if (id.startsWith("http://") || id.startsWith("https://")) {
    const parts = id.split("/").filter(Boolean);
    id = parts[parts.length - 1];
  }

  const url = `${BASE}/stream/${stremioType}/${encodeURIComponent(id)}.json`;

  try {
    const res = await axios.get(url, {
      signal,
      headers: {
        ...commonHeaders,
        Accept: "application/json",
      },
    });

    const streamsData = res.data?.streams || [];
    const streams: Stream[] = [];

    for (const s of streamsData) {
      const streamUrl = s.url || s.externalUrl;
      if (!streamUrl) continue;

      let streamType = "mp4";
      if (streamUrl.includes(".m3u8")) streamType = "m3u8";
      else if (streamUrl.includes(".mkv")) streamType = "mkv";

      let quality = "Auto";
      const titleText = `${s.title || ""} ${s.name || ""} ${s.description || ""}`;
      const qMatch = titleText.match(/\b(2160p|1080p|720p|480p|360p)\b/i);
      if (qMatch) {
        quality = qMatch[1];
      } else if (s.behaviorHints?.videoSize) {
        const gb = s.behaviorHints.videoSize / (1024 * 1024 * 1024);
        quality = `${gb.toFixed(1)}GB`;
      }

      streams.push({
        server: s.name || "HdHub",
        link: streamUrl,
        type: streamType,
        quality,
        headers: s.behaviorHints?.proxyHeaders?.request || undefined,
      });
    }

    return streams;
  } catch (e) {
    console.error("HdHub getStream error:", e);
    return [];
  }
};
