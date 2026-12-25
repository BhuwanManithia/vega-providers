import { ProviderContext, SettingsField } from "../types";
import { syncAddons } from "./helpers";

export const getSettingsSchema = async function ({
  providerContext,
}: {
  providerContext: ProviderContext;
}): Promise<SettingsField[]> {
  const addons = await syncAddons(providerContext);

  const fields: SettingsField[] = [
    {
      key: "newStremioUrl",
      type: "text",
      label: "➕ Naya Stremio Addon URL daalein",
      description: "URL paste karke Save karein. Add hone ke baad yeh box khali ho jayega.",
      defaultValue: "",
      placeholder: "https://example.com/manifest.json",
    },
  ];

  for (const addon of addons) {
    fields.push({
      key: addon.id,
      type: "text",
      label: `✅ ${addon.name}`,
      description: "Delete karne ke liye ya toh niche wala Delete toggle ON karo, ya is box mein DELETE likho, ya URL khali chhod do.",
      defaultValue: addon.url,
    });
    fields.push({
      key: `${addon.id}_delete`,
      type: "toggle",
      label: `🗑️ Delete ${addon.name}`,
      description: `ON karke Save karoge toh ${addon.name} hat jayega.`,
      defaultValue: false,
    });
  }

  return fields;
};