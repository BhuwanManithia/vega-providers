import { EpisodeLink, Info, ProviderContext } from "../types";
import { getAllAddonUrls, normalizeBaseUrl } from "./helpers";

const CINEMETA_BASE = "https://v3-cinemeta.strem.io";

const extractId = (link: string): string => {
  let id = link.trim();
  if (id.includes("|")) {
    const parts = id.split("|");
    id = parts[parts.length - 1];
  }
  if (id.startsWith("http://") || id.startsWith("https://")) {
    const parts = id.split("/").filter(Boolean);
    id = parts[parts.length - 1];
  }
  return id;
};

const fetchMetaFromSources = async (
  id: string,
  providerContext: ProviderContext,
  preferredType?: "movie" | "series"
): Promise<{ meta: any; detectedType: "movie" | "series" } | null> => {
  const { axios, commonHeaders } = providerContext;
  const types: ("movie" | "series")[] = preferredType
    ? [preferredType, preferredType === "series" ? "movie" : "series"]
    : ["movie", "series"];

  // 1. Cinemeta
  for (const t of types) {
    try {
      const url = `${CINEMETA_BASE}/meta/${t}/${encodeURIComponent(id)}.json`;
      const res = await axios.get(url, { headers: { ...commonHeaders }, timeout: 8000 });
      if (res.data?.meta) {
        return { meta: res.data.meta, detectedType: (res.data.meta.type || t) as "movie" | "series" };
      }
    } catch {}
  }

  // 2. Configured Stremio addons
  const addons = await getAllAddonUrls(providerContext);
  for (const addon of addons) {
    const baseUrl = normalizeBaseUrl(addon.url);
    for (const t of types) {
      try {
        const url = `${baseUrl}/meta/${t}/${encodeURIComponent(id)}.json`;
        const res = await axios.get(url, { headers: { ...commonHeaders }, timeout: 8000 });
        if (res.data?.meta) {
          return { meta: res.data.meta, detectedType: (res.data.meta.type || t) as "movie" | "series" };
        }
      } catch {}
    }
  }

  return null;
};

export const getMeta = async function ({
  link,
  providerContext,
}: {
  link: string;
  provider: any;
  providerContext: ProviderContext;
}): Promise<Info> {
  const id = extractId(link);

  const preferredType: "movie" | "series" | undefined = link.startsWith("series|")
    ? "series"
    : link.startsWith("movie|")
    ? "movie"
    : undefined;

  const found = await fetchMetaFromSources(id, providerContext, preferredType);

  if (!found) {
    const isSeries = preferredType === "series" || id.includes(":");
    return {
      title: "Stremio Content",
      image: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba",
      synopsis: "Details not found. You can still try streaming.",
      imdbId: id.startsWith("tt") ? id.split(":")[0] : "",
      type: isSeries ? "series" : "movie",
      linkList: isSeries
        ? [
            {
              title: "Episodes",
              quality: "Auto",
              episodesLink: id,
            },
          ]
        : [
            {
              title: "Stremio Streams",
              quality: "Auto",
              directLinks: [{ title: "Play Now", link: id, type: "movie" }],
            },
          ],
    };
  }

  const { meta, detectedType } = found;
  const isSeries =
    detectedType === "series" ||
    meta.type === "series" ||
    (Array.isArray(meta.videos) && meta.videos.length > 0);

  return {
    title: meta.name || "Untitled",
    image: meta.poster || meta.background || "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba",
    poster: meta.poster || meta.background,
    logo: meta.logo,
    synopsis: meta.description || "No description available.",
    imdbId: meta.imdb_id || (meta.id?.startsWith("tt") ? meta.id.split(":")[0] : id.split(":")[0]),
    type: isSeries ? "series" : "movie",
    tags: Array.isArray(meta.genres) ? meta.genres : [],
    cast: Array.isArray(meta.cast) ? meta.cast : [],
    rating: meta.imdbRating ? String(meta.imdbRating) : undefined,
    linkList: isSeries
      ? [
          {
            title: "Episodes",
            quality: "Auto",
            episodesLink: id,
          },
        ]
      : [
          {
            title: "Stremio Streams",
            quality: "Auto",
            directLinks: [
              {
                title: `Play ${meta.name || "Now"}`,
                link: id,
                type: "movie",
              },
            ],
          },
        ],
  };
};

export const getEpisodeLinks = async function ({
  url,
  providerContext,
}: {
  url: string;
  providerContext: ProviderContext;
}): Promise<EpisodeLink[]> {
  const id = extractId(url);
  const found = await fetchMetaFromSources(id, providerContext, "series");

  if (found && Array.isArray(found.meta?.videos) && found.meta.videos.length > 0) {
    const poster = found.meta.poster || found.meta.background || undefined;
    return found.meta.videos.map((v: any) => {
      const season = v.season ?? 1;
      const episode = v.episode ?? 1;
      const epTitle = v.title || v.name || "";
      const label = `S${season} E${episode}${epTitle ? ` - ${epTitle}` : ""}`;
      const epLink = v.id || `${id}:${season}:${episode}`;
      return {
        title: label,
        link: epLink,
        description: v.overview || undefined,
        image: v.thumbnail || poster,
      };
    });
  }

  return [
    {
      title: "S1 E1",
      link: `${id}:1:1`,
      description: "Episode 1",
    },
  ];
};