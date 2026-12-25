import { ProviderContext, SettingsField } from "../types";

export const getSettingsSchema = async function ({
  providerContext,
}: {
  providerContext: ProviderContext;
}): Promise<SettingsField[]> {
  return [
    {
      key: "stremioUrls",
      type: "text",
      label: "Stremio Addon Manifest URLs",
      description: "Ek ya zyada Stremio manifest.json URLs daalo (comma ya new line se separate karke).",
      defaultValue: "",
      placeholder: "https://example.com/manifest.json",
    },
  ];
};
