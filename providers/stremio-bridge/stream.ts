import { Stream, ProviderContext } from "../types";
import { getAllAddonUrls, normalizeBaseUrl } from "./helpers";

const cleanLink = (link: string): string => {
  let id = link.trim();
  if (id.includes("|")) {
    const parts = id.split("|");
    id = parts[parts.length - 1];
  }
  return id;
};

export const getStream = async function ({
  link,
  type,
  signal,
  providerContext,
}: {
  link: string;
  type: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
  isDownload?: boolean;
}): Promise<Stream[]> {
  const { axios, commonHeaders } = providerContext;
  const addons = await getAllAddonUrls(providerContext);
  if (addons.length === 0) return [];

  const stremioType = type === "series" ? "series" : "movie";
  const cleanId = cleanLink(link);
  const allStreams: Stream[] = [];

  for (const addon of addons) {
    const baseUrl = normalizeBaseUrl(addon.url);
    const streamUrl = `${baseUrl}/stream/${stremioType}/${encodeURIComponent(cleanId)}.json`;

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
          server: addon.name || "Stremio",
          link: streamLink,
          type: streamType,
          quality,
          tag: s.name || undefined,
          headers: s.behaviorHints?.proxyHeaders?.request || undefined,
        });
      }
    } catch (e) {
      console.error(`Stremio Bridge fetch failed for ${addon.name}:`, e);
    }
  }

  return allStreams;
};