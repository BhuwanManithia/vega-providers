import { ProviderContext } from "../types";

export interface AddonItem {
  id: string;
  url: string;
  name: string;
}

const LIST_KEY = "stremioAddonsList";

export const normalizeBaseUrl = (url: string) =>
  url.trim().replace(/\/manifest\.json$/i, "").replace(/\/$/, "");

export const fetchAddonName = async (
  url: string,
  providerContext: ProviderContext
): Promise<string> => {
  try {
    const baseUrl = normalizeBaseUrl(url);
    const res = await providerContext.axios.get(`${baseUrl}/manifest.json`, {
      headers: { ...providerContext.commonHeaders },
      timeout: 8000,
    });
    return res.data?.name || "Stremio Addon";
  } catch {
    return "Stremio Addon";
  }
};

export const syncAddons = async (
  providerContext: ProviderContext
): Promise<AddonItem[]> => {
  const { kvStore } = providerContext;
  let list: AddonItem[] = [];

  const rawList = await kvStore.get<string>(LIST_KEY);
  if (rawList) {
    try {
      const parsed = JSON.parse(rawList);
      if (Array.isArray(parsed)) list = parsed;
    } catch {}
  }

  // 1. Legacy keys ko migrate karo (purane URL yahan atke the)
  const legacyKeys = ["stremioUrl1", "stremioUrl2", "stremioUrl3", "stremioUrl4", "stremioUrl5", "stremioUrl6"];
  for (const k of legacyKeys) {
    const val = ((await kvStore.get<string>(k)) || "").trim();
    if (val.startsWith("http")) {
      const norm = normalizeBaseUrl(val);
      if (!list.some((a) => normalizeBaseUrl(a.url) === norm)) {
        const name = await fetchAddonName(val, providerContext);
        list.push({
          id: "addon_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
          url: val,
          name,
        });
      }
      await kvStore.set(k, "");
    }
  }

  const legacySingle = ((await kvStore.get<string>("stremioUrls")) || "").trim();
  if (legacySingle) {
    const parts = legacySingle.split(/[\n,]+/).map((u) => u.trim()).filter((u) => u.startsWith("http"));
    for (const u of parts) {
      const norm = normalizeBaseUrl(u);
      if (!list.some((a) => normalizeBaseUrl(a.url) === norm)) {
        const name = await fetchAddonName(u, providerContext);
        list.push({
          id: "addon_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
          url: u,
          name,
        });
      }
    }
    await kvStore.set("stremioUrls", "");
  }

  // 2. Upar wale "newStremioUrl" box ko promote karo
  const newUrl = ((await kvStore.get<string>("newStremioUrl")) || "").trim();
  if (newUrl.startsWith("http")) {
    const norm = normalizeBaseUrl(newUrl);
    const exists = list.some((a) => normalizeBaseUrl(a.url) === norm);
    if (!exists) {
      const name = await fetchAddonName(newUrl, providerContext);
      list.push({
        id: "addon_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
        url: newUrl,
        name,
      });
    }
    await kvStore.set("newStremioUrl", "");
  }

  // 3. Delete toggle aur URL box check karo
  const updatedList: AddonItem[] = [];
  for (const item of list) {
    const deleteFlag = await kvStore.get<boolean>(`${item.id}_delete`);
    if (deleteFlag === true) {
      await kvStore.set(`${item.id}_delete`, false);
      await kvStore.set(item.id, "");
      continue;
    }

    const fieldVal = await kvStore.get<string>(item.id);
    if (typeof fieldVal === "string") {
      const trimmed = fieldVal.trim();
      if (!trimmed || !trimmed.startsWith("http") || /^(delete|del|remove)$/i.test(trimmed)) {
        continue; // Delete
      }
      if (normalizeBaseUrl(trimmed) !== normalizeBaseUrl(item.url)) {
        const newName = await fetchAddonName(trimmed, providerContext);
        updatedList.push({ ...item, url: trimmed, name: newName });
      } else {
        updatedList.push(item);
      }
    } else {
      updatedList.push(item);
    }
  }

  const seen = new Set<string>();
  const finalList = updatedList.filter((a) => {
    const n = normalizeBaseUrl(a.url);
    if (seen.has(n)) return false;
    seen.add(n);
    return true;
  });

  await kvStore.set(LIST_KEY, JSON.stringify(finalList));
  return finalList;
};

export const getAllAddonUrls = async (
  providerContext: ProviderContext
): Promise<AddonItem[]> => {
  return await syncAddons(providerContext);
};