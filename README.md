# lung.work

[Play on the web](https://lung.work/play/) · [Download for Android 12+](https://lung.work/lung-work.apk) · [Watch a full round](media/full-session.mp4) · [Feedback on X](https://x.com/therohitdas)

Take Kito the flying fox out for a flight. Follow the rising path as you breathe in, hold at the top, then glide down as you breathe out. Pick a comfortable pace. Pause or stop whenever you want.

![Kito flying through Cherry Orchard](media/cherry.png)

## Share a flight

Open [one minute of Easy](https://lung.work/play/?preset=easy), [three rounds of Box](https://lung.work/play/?preset=box&rounds=3) or [a custom rhythm](https://lung.work/play/?inhale=3.5&exhale=4&rounds=8). Use **Routines → Copy link** to share a preview. [Install the agent skill](https://lung.work/agents/) or [read the instructions](skills/breathing-exercises/SKILL.md) to make links in chat.

## Play

- Your first flight starts with **Easy**. Breathe in for 4 seconds and out for 6, with no holds. Six rounds take one minute after the countdown. Existing players keep their pinned timing.
- Turn the phone sideways. Tap **Routines** to try a preset, change rounds or create your own. Tap **Pin to home** for the default. Timing controls use half-second increments. Set either hold to zero to omit it.
- A completed flight earns 8 coins. The first item you choose costs 7. Later prices range from 24 to 120. Coins and berries appear in groups of 5–11 near the top of selected climbs. Some climbs stay clear, including every inhale under 3 seconds. The wallet reward stays fixed across routines.
- Mill Run is open immediately. Cherry Orchard unlocks at 3 completed flights and Lantern Lake at 7. An existing beta save keeps its last selected route, equipment and wallet.
- The moon switches to low red light. Sound & play has music, volume, effects, breathing cues, reduced motion and feedback. Picking local music stores a copy on this device. Selecting a built-in track or Off removes that copy.
- **Sound & play → Vibration** is on by default, even when muted or in night mode. Feel one pulse to breathe in and two to breathe out, with lighter taps for pauses, controls and pickups. Turn off **Show pickups** for just the timing cues during each round. Android follows the phone’s touch feedback setting. Browser vibration depends on device and browser support.
- Optional Android [flight invitations](docs/reminders.md) support Fly now and Later. Quiet hours run from 10 pm to 8 am. If enabled, learning uses only local completion times. The browser game links to the APK for notifications.

There is no login or account sync. The APK and each browser profile have separate saves. The browser uses local storage for routines, flight totals, wallet and settings. Android imports existing WebView saves on first upgrade and uses private app preferences for progress, settings and reminders. Imported music uses IndexedDB. Clearing storage or uninstalling loses that copy. The browser site uses Cloudflare Web Analytics for aggregate traffic and page performance. The offline Android game has no analytics script. Neither version uses a microphone. Feedback opens a public post draft on X for you to review.

## Develop

The game runs from plain HTML, CSS and JavaScript in [app](app). The Android host loads that same folder in a local WebView. The landing page lives in [site](site). Use Node.js 22+, Chrome and npm for development.

```sh
npm ci
npm test
python3 -m http.server 8000 --bind 127.0.0.1 --directory app
```

Visit http://127.0.0.1:8000/ for the game. Browser tests use disposable profiles. For the full site including downloads, build the APK or set APK to the path of an existing signed APK, then run the following.

```sh
npm run build
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist/site
```

### Android

Install JDK 17 and Android SDK platform 35 with Build Tools 35.0.0. Set JAVA_HOME and ANDROID_HOME and run `bash android/build.sh`. ANDROID_JAR and BUILD_TOOLS can override the SDK paths. The signed output is `dist/lung-work-beta.apk`. The package ID remains work.lung.beta for updates. A new machine generates its own development signing key under the home directory. Keep the original signing identity private and backed up. Only the matching key can update an existing install. See [reminder testing](docs/reminders.md) for the JVM tests.

### Customize with your coding agent

- [Game menus](app/game.js) define the wallet, route requirements and routines. [Flight timing](app/flight.js) controls the breathing path, pickup windows and rewards.
- [Scenery](app/scenery.js) and [sprites](app/sprites.js) draw the parallax layers and pixel animations. Run `node scripts/icon.cjs` to rebuild Kito’s web and Android icons after changing the grid.
- [Audio](app/audio.js) mixes the included tracks and effects. [Capture instructions](docs/media.md) cover screenshots, the sample saves and the timed video capture.
- [Public links](app/links.js) feed the game and landing page. Keep the external link allowlist in MainActivity.java in sync.
- [Release notes](docs/deployment.md) cover the static site, HTTPS and serving the APK. The Jersey typeface includes its [font license](app/assets/Jersey-LICENSE.txt).

## Terms and website

The beta is available for [personal use and private customisation](LICENSE.md). Commercial use and redistribution are reserved. See the [EULA](https://lung.work/eula/), [privacy notice](https://lung.work/privacy/) and [breathing safety guidance](https://lung.work/safety/). These are also in **Sound & play → Safety & terms** offline.

The [guides](https://lung.work/guides/) and policies are generated at build time using Python 3.9+. See [search, content and page tests](docs/search.md) and [audience research](docs/audience.md). Run `node scripts/capture.cjs guides` for the Easy, Box and editor screenshots.
