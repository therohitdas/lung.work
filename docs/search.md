# Search and answer discovery for lung.work

The [audience notes](audience.md) explain the competitor sample, likely questions and five adult personas. This is a qualitative plan. It makes no claims about traffic, diagnoses or rankings.

## Which page answers which question?

| Intent | Destination | First useful action |
| --- | --- | --- |
| Play a breathing game without registering | [Home](https://lung.work/) | See a real route and play in the browser |
| One-minute breathing exercise without holds | [Easy](https://lung.work/guides/one-minute-breathing/) | Preview six ten-second rounds |
| 4–4–4–4 box breathing timer | [Box](https://lung.work/guides/box-breathing-timer/) | See both pauses and why four rounds last 64 seconds |
| Custom inhale, hold and exhale times | [Editor](https://lung.work/guides/custom-breathing-timer/) | Build an exact minute in half-second steps |
| Offline breathing app without login | [Android](https://lung.work/guides/android-breathing-game/) | Compare saves, permissions, package signing and update choices |
| A quiet evening reminder | [Night](https://lung.work/guides/quiet-breathing-reminders/) | Separate game sound from Android alert sound |

Avoid promising relief, sleep or medical outcomes. Describe what actually happens when someone taps a control. Keep the main page focused on play, and the guides focused on one question each.

## Search and AI answers

- The build puts the opening answer, supporting details, internal links, source links and real screenshots in HTML before JavaScript runs. This follows [Google’s guidance on generative AI search](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).
- The game and site use VideoGame and WebSite data. The guides include [Article metadata](https://developers.google.com/search/docs/appearance/structured-data/article) with the project as author. There are no invented reviews or ratings. [Google’s app results](https://developers.google.com/search/docs/appearance/structured-data/software-app) require a rating or review for eligibility.
- Use [canonical URLs in the sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap). Preset fragments share the game URL. Check the edge copy of robots.txt after a deploy because Cloudflare can prepend its own signals or serve cached rules. The intended search crawlers include Googlebot, Bingbot and [OAI-SearchBot](https://developers.openai.com/api/docs/bots/). Training and search are separate settings.
- Check coverage in the verified Google Search Console and Bing Webmaster Tools properties when access is available. Submit https://lung.work/sitemap.xml and inspect the homepage plus the guides. After four weeks compare clicks, impressions, query language and landing pages. Test a fixed set of the questions above in answer engines and record linked sources with the date. A small sample is directional only. Keep game saves private.

## Editing and testing

Use Python 3.9+ for the static build. Edit the landing page in site/, guide copy in scripts/guides.json, and shared offline policy text in app/notices.js. Keep the latter a single JSON object assigned to window.FlightNotes. Update effective dates, screenshots, links and LICENSE.md when the content changes. Rebuild the APK if the contents of app/ change. Run the following with the first command block in a separate terminal.

```sh
npm run build
python3 -m http.server 8151 --bind 127.0.0.1 --directory dist/site
```

```sh
node tests/site.cjs
SITE_URL=https://lung.work node tests/site.cjs
```

The test checks the sitemap, metadata, page widths, local references, prompt success and fallback, and preset previews. It uses a disposable browser with a simulated clipboard. Check actual index coverage separately. Update the expected page count and guide list when adding articles.
