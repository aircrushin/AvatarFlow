# AvatarFlow — Product Hunt Launch Kit

## 1. Launch Details

- **Product Name**: `AvatarFlow`
- **Website Link**: `https://avatar.prompt-minder.com`
- **Additional Links**:
  - Interactive Brand Studio (No Login): `https://avatar.prompt-minder.com/try`
  - Live PH Launch Demo: `https://avatar.prompt-minder.com/e/product-hunt-launch`
  - GitHub (MIT): `https://github.com/aircrushin/AvatarFlow`
- **Topics (pick 3)**: `Design Tools`, `Marketing`, `Open Source` *(alternatives: `Events`, `Developer Tools`)*
- **Pricing**: `Free Options` *(MIT self-hosting + free `/try` studio; hosted single-event campaigns from $99)*

### Tagline (<= 60 chars)

- **Option A (Recommended, 52 chars)**:
  `Turn your logo into branded event avatars in seconds`
- **Option B (51 chars)**:
  `Branded avatar microsites from your logo in seconds`
- **Option C (58 chars)**:
  `Open-source branded avatar generator for events & launches`

### Description (<= 260 chars — 245 chars)

```text
Upload your logo to auto-extract brand colors and launch a scannable avatar microsite in minutes. Choose from 20 commercial-safe CC0 styles, add custom frames & stickers, and export 1024px PNGs. Open-source (MIT), privacy-first, no login to try.
```

---

## 2. Maker's First Comment

```markdown
Hey Product Hunt! 👋

I built **AvatarFlow** after noticing how often conference attendees, launch supporters, and community members want to show they're part of an event — yet organizers usually settle for static badge templates or spend days building a one-off campaign page.

With AvatarFlow, you upload your logo once, extract your brand palette automatically, pick from 20 commercial-safe CC0 1.0 avatar styles, add a custom border & campaign sticker, and publish a scannable mobile microsite in minutes.

### Try it right now (no signup required)
- **Interactive Brand Studio**: https://avatar.prompt-minder.com/try — drop in your own logo (processed in memory, never stored) to auto-extract colors, preview the mobile microsite, and download a 1024px HD PNG.
- **Live Product Hunt Launch Demo**: https://avatar.prompt-minder.com/e/product-hunt-launch — experience the attendee flow yourself and grab a Launch Day avatar!
- **All Live Demos**: https://avatar.prompt-minder.com/showcase (Conference, Team Offsite, Launch Day)

### What makes it different
- **20 pure CC0 1.0 styles**: Powered by the open-source DiceBear engine, filtered strictly to commercial-safe, attribution-free styles (Notionists, Pixel Art, Open Peeps, Lorelei, Cats, etc.).
- **WYSIWYG 1024px PNG export on the edge**: Crisp vector-to-PNG rendering via WASM on Cloudflare Workers, including CJK sticker font support and smooth saving in mobile/in-app browsers.
- **Privacy-first by design**: We only store anonymous seed hashes for campaign analytics (views, generations, downloads, shares + CSV export) — zero personal user data collected.
- **Open-source & flexible**: Self-host for free under MIT (https://github.com/aircrushin/AvatarFlow), or use hosted single-event campaigns starting at $99.

I'd love your honest feedback:
1. Try uploading your own product logo in `/try` — did the extracted palette match your brand?
2. What sticker layouts, frame styles, or integrations (Luma, Eventbrite, Slack/Discord bots) would you want for your next launch or event?

Thanks for checking it out — happy to answer any questions about the product or the Next.js + WASM + Cloudflare Workers stack! 🚀
```

---

## 3. Gallery Slides Plan (1270×760)

| Slide | Visual Focus | Headline Copy |
| --- | --- | --- |
| **1 (Cover)** | Logo upload -> extracted brand palette -> 3-5 branded 1024px avatars (Notionists / Pixel Art / Open Peeps / Lorelei) | **Upload your logo. Get branded avatars in 15s.** |
| **2** | `/try` Interactive Brand Studio highlighting auto color extraction, bottom sticker banner, and 20 CC0 styles | **No login needed — test your brand live** |
| **3** | Mobile mockup of `/e/product-hunt-launch` scan-to-create flow (Landing -> Customize -> Download & Share) | **One QR code. Zero app installs.** |
| **4** | Admin dashboard + campaign analytics (views, generations, downloads, shares + CSV export) | **Built-in campaign analytics & CSV export** |
| **5 (Optional)** | Architecture & trust summary (MIT, CC0 1.0, Privacy-first, EN/ZH/JA) | **Open-source (MIT) · Commercial-safe · Privacy-first** |

---

## 4. 30-Second Demo Video / GIF Script

1. **0–5s**: Open `https://avatar.prompt-minder.com/try` and drop in a logo -> primary & secondary brand colors update automatically.
2. **5–12s**: Type `LAUNCH DAY 2026` into the sticker field, click through 3-4 avatar styles, and hit `Shuffle avatar`.
3. **12–18s**: Switch to the `Mobile Microsite Preview` tab to show the branded QR attendee page.
4. **18–24s**: Click `Download 1024px PNG` and reveal the exported HD avatar.
5. **24–30s**: Close on `/e/product-hunt-launch` and the GitHub / homepage URL.

---

## 5. Social Launch Post (X / Twitter)

```text
Just launched AvatarFlow on @ProductHunt 🚀

Turn your brand logo into a scannable avatar microsite for conferences, launches, and communities — in minutes.

✨ Auto-extract brand colors from any logo
🎨 20 commercial-safe CC0 1.0 avatar styles
📱 Mobile-ready QR microsite + 1024px HD PNG export
🔓 Open-source (MIT) & privacy-first

Try it with your own logo right now (no signup):
https://avatar.prompt-minder.com/try

Support our launch on Product Hunt 👇
[Insert your PH launch URL]
```

---

## 6. Pre-Launch Checklist

- [x] Custom domain live: `https://avatar.prompt-minder.com`
- [x] English default + `Accept-Language` auto-switch (`en` / `zh` / `ja`)
- [x] No-login Brand Studio live at `/try`
- [x] International demo campaigns seeded at `/showcase`
- [x] Contact link: using default GitHub Issues (can override anytime via `NEXT_PUBLIC_CONTACT_EMAIL` or `NEXT_PUBLIC_CONTACT_URL` in `apps/avatarflow/wrangler.toml`)
- [ ] Enable Cloudflare Web Analytics on `avatar.prompt-minder.com`
- [ ] Capture 4-5 Gallery images (1270×760) + 30s demo GIF/video
