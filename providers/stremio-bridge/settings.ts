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
      description: "Yahan manifest.json URL paste karke Save karein. Save karte hi yeh niche apne naam ke saath add ho jayega aur yeh box khali ho jayega.",
      defaultValue: "",
      placeholder: "https://example.com/manifest.json",
    },
  ];

  for (const addon of addons) {
    fields.push({
      key: addon.id,
      type: "text",
      label: `✅ ${addon.name}`,
      description: "Is addon ko delete karne ke liye is box ka URL khali karke Save karein.",
      defaultValue: addon.url,
    });
  }

  return fields;
};