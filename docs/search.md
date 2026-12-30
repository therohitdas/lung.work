# Search and answer discovery for lung.work

The [audience notes](audience.md) explain the competitor sample, likely questions and five adult personas. This is a qualitative plan. It makes no claims about traffic, diagnoses or rankings.

## Which page answers which question?

| Intent | Destination | First useful action |
| --- | --- | --- |
| Play a breathing game without registering | [Home](https://lung.work/) | See a real route and play in the browser |
| One-minute breathing exercise without holds | [Easy](https://lung.work/guides/one-minute-breathing/) | Preview six ten-second rounds |
| 4–4–4–4 box breathing timer | [Box](https://lung.work/guides/box-breathing-timer/) | See both pauses and why four rounds last 64 seconds |
| Wind down at bedtime | [Bedtime](https://lung.work/guides/breathing-before-sleep/) | Preview a muted one-minute flight in night mode |
| Breathing during a stressful day | [Stress](https://lung.work/guides/breathing-for-stress/) | Try Easy or shorten the count |
| Equal inhale and exhale | [Even](https://lung.work/guides/equal-breathing-timer/) | Compare two patterns without pauses |
| 4–7–8 timer | [4–7–8](https://lung.work/guides/4-7-8-breathing-timer/) | Check the hold and try four rounds |
| 6–6–9 timer | [6–6–9](https://lung.work/guides/6-6-9-breathing-timer/) | Verify the order and adjust rounds |
| GRC breathing pacer | [GRC](https://lung.work/guides/grc-breathing-timer/) | Check the difference between hold and rest |
| Custom inhale, hold and exhale times | [Editor](https://lung.work/guides/custom-breathing-timer/) | Build an exact minute in half-second steps |
| Offline breathing app without login | [Android](https://lung.work/guides/android-breathing-game/) | Compare saves, permissions, package signing and update choices |
| Compare six breathing patterns | [Flight times](https://lung.work/guides/breathing-patterns/) | Choose by length and holds, then preview a flight |
| Share a rhythm from an AI assistant | [Agent skill](https://lung.work/agents/) | Get a short, playable URL |
| A quiet evening reminder | [Night](https://lung.work/guides/quiet-breathing-reminders/) | Separate game sound from Android alert sound |

Avoid promising relief, sleep or medical outcomes. Describe what actually happens when someone taps a control. Keep the main page focused on play, and the guides focused on one question each.

## Search and AI answers

- The build puts the opening answer, supporting details, internal links, source links and real screenshots in HTML before JavaScript runs. This follows [Google’s guidance on generative AI search](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).
- The game and site use VideoGame and WebSite data. The guides include [Article metadata](https://developers.google.com/search/docs/appearance/structured-data/article) with the project as author. There are no invented reviews or ratings. [Google’s app results](https://developers.google.com/search/docs/appearance/structured-data/software-app) require a rating or review for eligibility.
- Use [canonical URLs in the sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap). Preset, custom and fragment links share the game canonical URL. Check the edge copy of robots.txt after a deploy because Cloudflare can prepend its own signals or serve cached rules. The intended search crawlers include Googlebot, Bingbot and [OAI-SearchBot](https://developers.openai.com/api/docs/bots/). Training and search are separate settings.
- Check coverage in the verified Google Search Console and Bing Webmaster Tools properties when access is available. Submit https://lung.work/sitemap.xml and inspect the homepage plus the guides. After four weeks compare clicks, impressions, query language and landing pages. Test a fixed set of the questions above in answer engines and record linked sources with the date. A small sample is directional only. Keep game saves private.

## Editing and testing

Use Python 3.9+ for the static build. Edit the landing page in site/, timer titles and session choices in scripts/routines.json, the Box guide in site/box.html, the other 5 walkthroughs in site/techniques/, the comparison in scripts/compare.json, stress and bedtime in scripts/breaks.json, support articles in scripts/guides.json, and shared offline policy text in app/notices.js. Keep the latter a single JSON object assigned to window.FlightNotes. Update effective dates, screenshots, links and LICENSE.md when the content changes. Rebuild the APK if the contents of app/ change. Run the following with the first command block in a separate terminal.

```sh
npm run build
python3 -m http.server 8151 --bind 127.0.0.1 --directory dist/site
```

```sh
npm run test:site
SITE_URL=https://lung.work npm run test:site
```

The tests check the sitemap, metadata, page widths, local references, prompt fallback and preset previews. They also follow timer shortcuts through the game’s URL parser, start custom flights, and run the animated lessons with a simulated clock. The browser profile and clipboard are disposable. Check actual index coverage separately. Update the expected page count and guide list when adding articles.

The 5 interval guides share the layout in `site/techniques/timer.html`. Each guide supplies a walkthrough, timer cards, questions and research links. Keep the `$lesson`, `$timers` and `<!-- questions -->` markers in its HTML. The builder in `scripts/techniques.py` uses the phase lengths from `scripts/pages.py` to draw a matching route and calculate durations. In the browser, `site/box.js` handles both the square and these routes. Keep a real `/play/` URL on every `data-flight` link so it works without JavaScript.

## Playable links and agent discovery

Edit `skills/breathing-exercises/SKILL.md` when the link grammar changes. The build publishes this one file at `/skills.md`, `/skill.md` and `/SKILL.md`, in a ZIP and under both discovery directories. [The discovery index](https://lung.work/.well-known/agent-skills/index.json) includes a SHA-256 digest. [The legacy index](https://lung.work/.well-known/skills/index.json) lists files. The [agent overview](https://lung.work/llms.txt) points to the presets and primary pages. Test discovery without installing anything.

```sh
npx skills add http://127.0.0.1:8151 --list
npx skills add https://lung.work --list
```

Keep the supported phases, half-second steps, limits and default times in sync with `app/share.js`, `app/game.js`, `site/agents.html` and the comparison guide. Shared previews never start a flight or change a pin. The URL carries public timing and optional temporary night and mute settings.

Run `node scripts/preset-previews.cjs` with the built site on port 8151 after updating the flight preview or preset defaults. Commit the six generated WebP screenshots under `site/images` and rebuild. Run `node scripts/guide-clips.cjs` from the repo root to record the six first rounds and muted night mode using Chrome, cwebp and ffmpeg. Commit the generated media/flight-*.mp4 and site/images/flight-*.webp files. The skill links to in-game screenshots. The agents page also links to the setup images. The build reuses the skill body in `llms.txt`.

## Browser performance

Run `bash scripts/web-images.sh` after updating game art, sprite frames or captures. This uses cwebp, Chrome and the project’s Playwright dependency. Commit the generated files in `site/images`. The production build uses Python to bundle the game, switch to compressed art and extract the original sound effects into a separate WAV. Offline builds keep the embedded recording.

Run the following against the staged or live host. Check the homepage, /play/ and /agents/ with both defaults and `--preset=desktop`. Include the comparison guide after changing the article template.

```sh
npx lighthouse@13.9.1 https://lung.work/ --chrome-flags="--headless=new --mute-audio" --output=html --output-path=/tmp/lung-mobile.html
npx lighthouse@13.9.1 https://lung.work/ --preset=desktop --chrome-flags="--headless=new --mute-audio" --output=html --output-path=/tmp/lung-desktop.html
```


## Assistant links

Keep the guide URLs in skills/breathing-exercises/SKILL.md current. The build publishes the same source in the installation package, agent discovery index and llms.txt. The browser tool in site/webmcp.js is optional. It returns a preview link and exact duration without reading a save or starting playback. Run node tests/webmcp.cjs after changing timings and verify plain links in a browser without WebMCP. Do not treat browser tool registration as evidence of search indexing.
