import { Info, ProviderContext } from "../types";

const CINEMETA_BASE = "https://v3-cinemeta.strem.io";

export const getMeta = async function ({
  link,
  providerContext,
}: {
  link: string;
  provider: any;
  providerContext: ProviderContext;
}): Promise<Info> {
  const { axios, commonHeaders } = providerContext;

  let id = link.trim();
  if (id.startsWith("http://") || id.startsWith("https://")) {
    const parts = id.split("/").filter(Boolean);
    id = parts[parts.length - 1];
  }

  const isSeries = id.includes(":") ? id.includes("series") : false;

  const fetchMetaForType = async (metaType: "movie" | "series") => {
    const url = `${CINEMETA_BASE}/meta/${metaType}/${encodeURIComponent(id)}.json`;
    const res = await axios.get(url, { headers: { ...commonHeaders } });
    return res.data?.meta || null;
  };

  try {
    let meta = await fetchMetaForType("movie");
    let detectedType: "movie" | "series" = "movie";

    if (!meta) {
      meta = await fetchMetaForType("series");
      detectedType = "series";
    }

    if (!meta) {
      return {
        title: "HdHub Content",
        image: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba",
        synopsis: "Details not found on Cinemeta. You can still try streaming.",
        imdbId: id.startsWith("tt") ? id : "",
        type: "movie",
        linkList: [
          {
            title: "HdHub Links",
            quality: "Auto",
            directLinks: [
              {
                title: "Play on HdHub",
                link: id,
                type: "movie",
              },
            ],
          },
        ],
      };
    }

    const rawType = meta.type === "series" ? "series" : detectedType;

    return {
      title: meta.name || "Untitled",
      image: meta.poster || meta.background || "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba",
      poster: meta.poster || meta.background,
      logo: meta.logo,
      synopsis: meta.description || "No description available.",
      imdbId: meta.imdb_id || (meta.id?.startsWith("tt") ? meta.id : ""),
      type: rawType,
      tags: Array.isArray(meta.genres) ? meta.genres : [],
      cast: Array.isArray(meta.cast) ? meta.cast : [],
      rating: meta.imdbRating ? String(meta.imdbRating) : undefined,
      linkList: [
        {
          title: "HdHub Streams",
          quality: "Auto",
          directLinks: [
            {
              title: `Play ${meta.name || "Now"}`,
              link: id,
              type: rawType === "series" ? "series" : "movie",
            },
          ],
        },
      ],
    };
  } catch (e) {
    console.error("HdHub getMeta error:", e);
    return {
      title: "HdHub Content",
      image: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba",
      synopsis: "Failed to load metadata, but you can try fetching streams.",
      imdbId: id.startsWith("tt") ? id : "",
      type: "movie",
      linkList: [
        {
          title: "HdHub Links",
          quality: "Auto",
          directLinks: [
            {
              title: "Play on HdHub",
              link: id,
              type: "movie",
            },
          ],
        },
      ],
    };
  }
};
