# Noor Hakim — Ramadan Family Quran Routine

A family Ramadan companion that runs in any phone browser: a parent creates a six-letter family code, each child joins with it on their own device, and the child's three daily acts — listening to a surah, praying the five prayers, hearing the parent's message — light a lantern on the parent's screen within seconds.

Live app: <https://ramadan-quran-hakim.pages.dev>

## What it does

- **Family code, no accounts.** The parent taps once to create a code; a child types the code and a first name. Nothing else is collected.
- **Daily companion.** Hakim shares a short message for each day of Ramadan, in Arabic or English, before the lantern.
- **Three daily tasks.** Listen to a surah (recitation verse by verse), tick each of the five prayers, hear the parent's message. Each finished task lights the child's lantern one step further (1/3, 2/3, 3/3).
- **The lantern on the parent's phone.** The child's page posts an event; the parent's page reads the shared family record every 5 seconds and shows every child, the lantern state, what was done and when.
- **Certificate.** The child's own photo (uploaded from the certificate, resized in the browser, kept on the device), printing locked until the last day of Ramadan by the Hijri (Umm al-Qura) calendar.
- **Printable decorations.** An A4 cut-out sheet: bunting flags spelling «رمضان كريم» and the child's name, plus lantern, crescent and star templates with a marked hole for the string. No images, cuts on plain A4.
- **Surprise box.** A finished listening session earns a gift that opens into a short tafsir of the last verses heard.
- **Games corner.** Hakim's learning games; in the English interface only the games that have an English version are listed.
- **Arabic and English interface, day and night themes, iftar countdown.**

## Stack

- Hand-written HTML, CSS and JavaScript. No framework, no build step, no bundler.
- Cloudflare Pages for hosting; Pages Functions (`functions/api/[[path]].js`) for the family API and the Quran proxy.
- Cloudflare KV: one JSON document per family code.

## Quran content

The app reads Quran content from the **Quran Foundation Content API** through a server-side proxy at `/api/qf/*`. The Pages Function holds the client credentials, requests an OAuth2 access token with the client-credentials grant, caches it, and attaches `x-auth-token` and `x-client-id` to each request, so the client secret never reaches the browser. If a Content API request fails, the app falls back to the public Quran.com API rather than leaving a child stuck.

Recitation audio: Mishary Alafasy, from the Quran.com audio library. Prayer times: AlAdhan API. Eid takbeer: a CC0 recording from the Internet Archive (item `Takbeers_Eid`), re-encoded to mono 64 kbps.

## Running locally

```bash
npm install -g wrangler           # or use npx wrangler
wrangler pages dev . --kv FAMILY_KV
```

Set these as Pages secrets/vars for the Quran proxy (the app still works without them, on the public Quran.com fallback):

| Name | Value |
| --- | --- |
| `QF_CLIENT_ID` | Quran Foundation client id |
| `QF_CLIENT_SECRET` | Quran Foundation client secret |
| `QF_ENV` | `production` or `prelive` |
| `QF_SCOPE` | optional, defaults to `content` with a granular-scope retry |

## Layout

```
index.html            the app (all screens)
app.js                state, sync, certificate, tafsir, games, i18n
companion.js          daily Ramadan messages in Arabic and English
style.css             all styling, including the print rules
decor-bunting.html    the A4 cut-out decoration sheet
decor.html            forwards the old decoration link to the cut-out sheet
privacy.html terms.html credits.html
functions/api/[[path]].js   family API + Quran Foundation proxy
assets/               Hakim artwork and the takbeer audio
```

## Privacy

No accounts, no analytics, no advertising. A family's data is a first name, daily task taps and the parent's message, keyed only by the family code. The child's photo never leaves the device.

## AI assistance

The implementation was written with an AI coding assistant. Quran text, translation, tafsir and recitation come from the Quran Foundation Content API and Quran.com; the Hakim illustrations are the Hakim brand assets.
