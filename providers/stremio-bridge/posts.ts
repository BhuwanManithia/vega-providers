import { Post, ProviderContext } from "../types";
import { getAllAddonUrls, normalizeBaseUrl } from "./helpers";

const CINEMETA_BASE = "https://v3-cinemeta.strem.io";

const mapMetaToPost = (item: any, isSeries = false): Post => ({
  title: item.name || "Untitled",
  link: isSeries ? `series|${item.id}` : item.id,
  image: item.poster || "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba",
});

export const getPosts = async function ({
  filter,
  page,
  providerValue,
  signal,
  providerContext,
}: {
  filter: string;
  page: number;
  providerValue: string;
  signal: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  const { axios, commonHeaders } = providerContext;

  if (filter.startsWith("addon|")) {
    const [, addonId, cType, cId] = filter.split("|");
    const addons = await getAllAddonUrls(providerContext);
    const target = addons.find((a) => a.id === addonId);
    if (!target) return [];

    const baseUrl = normalizeBaseUrl(target.url);
    const isSeries = cType === "series";
    const skip = page > 1 ? (page - 1) * 50 : 0;
    const url = skip > 0
      ? `${baseUrl}/catalog/${cType}/${cId}/skip=${skip}.json`
      : `${baseUrl}/catalog/${cType}/${cId}.json`;

    try {
      const res = await axios.get(url, { signal, headers: { ...commonHeaders } });
      const metas = res.data?.metas || [];
      return metas.map((m: any) => mapMetaToPost(m, isSeries));
    } catch (e) {
      console.error("Addon catalog fetch failed:", e);
      return [];
    }
  }

  const type = filter === "series" ? "series" : "movie";
  const url = `${CINEMETA_BASE}/catalog/${type}/top.json`;

  try {
    const res = await axios.get(url, { signal, headers: { ...commonHeaders } });
    const metas = res.data?.metas || [];
    if (page && page > 1) return [];
    return metas.slice(0, 60).map((m: any) => mapMetaToPost(m, type === "series"));
  } catch (e) {
    console.error("Stremio Bridge getPosts error:", e);
    return [];
  }
};

export const getSearchPosts = async function ({
  searchQuery,
  page,
  providerValue,
  signal,
  providerContext,
}: {
  searchQuery: string;
  page: number;
  providerValue: string;
  signal: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  const { axios, commonHeaders } = providerContext;
  const q = encodeURIComponent(searchQuery.trim());
  const urls = [
    { url: `${CINEMETA_BASE}/catalog/movie/top/search=${q}.json`, isSeries: false },
    { url: `${CINEMETA_BASE}/catalog/series/top/search=${q}.json`, isSeries: true },
  ];

  try {
    const responses = await Promise.all(
      urls.map((u) =>
        axios.get(u.url, { signal, headers: { ...commonHeaders } }).catch(() => null)
      )
    );
    const results: Post[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < responses.length; i++) {
      const res = responses[i];
      const metas = res?.data?.metas || [];
      for (const item of metas) {
        if (item?.id && !seen.has(item.id)) {
          seen.add(item.id);
          results.push(mapMetaToPost(item, urls[i].isSeries));
        }
      }
    }
    return results;
  } catch (e) {
    console.error("Stremio Bridge getSearchPosts error:", e);
    return [];
  }
};