# Stremio Bridge for Vega

A simple universal provider that bridges any Stremio addon (`manifest.json` URL) directly into the Vega app.

## ✨ Features
- Unlimited Stremio addons inside a single provider
- Add and delete URLs directly from Vega Settings (no code changes or rebuilds needed)
- Supports both Movies and Series (including episodes)
- Streams display the original addon name as the server

## 📦 Installation (In Vega App)
1. Open Vega App and go to **Settings → Provider Manager**.
2. Tap the **`+` (Add Provider)** button.
3. Enter the GitHub username: `BhuwanManithia`
   *(Or full URL: `https://github.com/BhuwanManithia/vega-providers`)*
4. Find **Stremio Bridge** in the list and **Install** it.

## ⚙️ How to Add Stremio Addon URLs
1. In Vega App, go to **Settings → Providers → Stremio Bridge**.
2. At the top, you will see **"➕ Add New Stremio Addon URL"**.
3. Paste your Stremio addon's `manifest.json` URL and tap **Save**.
   - Example: `https://example.com/manifest.json`
4. As soon as you save, it will be added below as **`✅ <Addon Name>`**, and the top box will clear automatically.
5. Use that same top box to add more URLs.

## 🗑️ How to Delete an Addon
You can remove any addon in two ways:
- Turn ON the **`🗑️ Delete <Addon Name>`** toggle below that addon and Save.
- Or type **`DELETE`** in that addon's URL box and Save (or simply clear the URL box).

## ⚠️ Disclaimer
This provider is only a bridge tool. It does not host, store, or distribute any media content. Users configure their own third-party Stremio URLs and are solely responsible for how they use them.

## 🙏 Credits
Based on `vega-org/providers-template`.
