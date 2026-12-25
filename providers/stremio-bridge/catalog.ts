import { Catalog, ProviderContext } from "../types";
import { getAllAddonUrls, normalizeBaseUrl } from "./helpers";

export const catalog = async function ({
  providerContext,
}: {
  signal?: AbortSignal;
  providerContext?: ProviderContext;
} = {}): Promise<Catalog[]> {
  const result: Catalog[] = [
    { title: "Popular Movies", filter: "movie" },
    { title: "Popular Series", filter: "series" },
  ];

  if (!providerContext) return result;

  const { axios, commonHeaders } = providerContext;
  const addons = await getAllAddonUrls(providerContext);

  for (const addon of addons) {
    const baseUrl = normalizeBaseUrl(addon.url);
    try {
      const res = await axios.get(`${baseUrl}/manifest.json`, { headers: commonHeaders });
      const addonName = res.data?.name || addon.name || "Addon";
      const addonCatalogs = Array.isArray(res.data?.catalogs) ? res.data.catalogs : [];

      for (const c of addonCatalogs) {
        const cType = c.type || "movie";
        const cId = c.id || "top";
        const cName = c.name || cType;
        result.push({
          title: `${addonName} - ${cName}`,
          filter: `addon|${addon.id}|${cType}|${cId}`,
        });
      }
    } catch (e) {
      console.error("Catalog manifest fetch error:", e);
    }
  }

  return result;
};

export const genres = catalog;