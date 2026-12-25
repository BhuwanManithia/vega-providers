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
  const id = link.trim();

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
        title: "Stremio Content",
        image: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba",
        synopsis: "Details not found on Cinemeta.",
        imdbId: id.startsWith("tt") ? id : "",
        type: "movie",
        linkList: [
          {
            title: "Stremio Streams",
            quality: "Auto",
            directLinks: [
              { title: "Play Now", link: id, type: "movie" },
            ],
          },
        ],
      };
    }

    const directLinks: any[] = [];
    if (detectedType === "series" && Array.isArray(meta.videos) && meta.videos.length > 0) {
      for (const v of meta.videos.slice(0, 150)) {
        directLinks.push({
          title: `S${v.season} E${v.episode} - ${v.title || v.name || ""}`.trim(),
          link: v.id,
          type: "series",
          image: v.thumbnail,
        });
      }
    } else {
      directLinks.push({
        title: `Play ${meta.name || "Now"}`,
        link: id,
        type: detectedType,
      });
    }

    return {
      title: meta.name || "Untitled",
      image: meta.poster || meta.background || "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba",
      poster: meta.poster || meta.background,
      logo: meta.logo,
      synopsis: meta.description || "No description available.",
      imdbId: meta.imdb_id || (meta.id?.startsWith("tt") ? meta.id : ""),
      type: detectedType,
      tags: Array.isArray(meta.genres) ? meta.genres : [],
      cast: Array.isArray(meta.cast) ? meta.cast : [],
      rating: meta.imdbRating ? String(meta.imdbRating) : undefined,
      linkList: [
        {
          title: detectedType === "series" ? "Episodes" : "Stremio Streams",
          quality: "Auto",
          directLinks,
        },
      ],
    };
  } catch (e) {
    console.error("Stremio Bridge getMeta error:", e);
    return {
      title: "Stremio Content",
      image: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba",
      synopsis: "Failed to load metadata.",
      imdbId: id.startsWith("tt") ? id : "",
      type: "movie",
      linkList: [
        {
          title: "Stremio Streams",
          quality: "Auto",
          directLinks: [
            { title: "Play Now", link: id, type: "movie" },
          ],
        },
      ],
    };
  }
};
