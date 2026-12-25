import { Post, ProviderContext } from "../types";

const CINEMETA_BASE = "https://v3-cinemeta.strem.io";

const mapMetaToPost = (item: any): Post => ({
  title: item.name || "Untitled",
  link: item.id,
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
  const type = filter === "series" ? "series" : "movie";

  const url = `${CINEMETA_BASE}/catalog/${type}/top.json`;

  try {
    const res = await axios.get(url, {
      signal,
      headers: { ...commonHeaders },
    });
    const metas = res.data?.metas || [];
    if (page && page > 1) return [];
    return metas.slice(0, 60).map(mapMetaToPost);
  } catch (e) {
    console.error("HdHub getPosts error:", e);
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
    `${CINEMETA_BASE}/catalog/movie/top/search=${q}.json`,
    `${CINEMETA_BASE}/catalog/series/top/search=${q}.json`,
  ];

  try {
    const responses = await Promise.all(
      urls.map((u) =>
        axios.get(u, { signal, headers: { ...commonHeaders } }).catch(() => null)
      )
    );

    const results: Post[] = [];
    const seen = new Set<string>();

    for (const res of responses) {
      const metas = res?.data?.metas || [];
      for (const item of metas) {
        if (item?.id && !seen.has(item.id)) {
          seen.add(item.id);
          results.push(mapMetaToPost(item));
        }
      }
    }

    return results;
  } catch (e) {
    console.error("HdHub getSearchPosts error:", e);
    return [];
  }
};
