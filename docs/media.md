# Game capture

Install Chrome, Node.js and FFmpeg with libx264 and AAC. From the repository root run the following commands.

```sh
npm install --prefix "$PWD" --no-save --ignore-scripts --no-package-lock playwright-core@1.66.1
node scripts/capture.cjs
```

The script opens the checked-out `app/index.html` in isolated, headless Chrome profiles. It overwrites the requested files in [media](../media/). Use `node scripts/capture.cjs --stills` for PNGs only. Pass one or more names such as `node scripts/capture.cjs menus full-session` to update individual groups. The other groups are `mill`, `cherry`, `lake` and `night`.

- [Full session](../media/full-session.mp4) starts with a fresh wallet and runs a single 6 · 6 · 9 round. The 27 seconds include the countdown and end screen. The script renders the game’s Web Audio effects and bundled music offline on the same clock, then fades the music over the last 450 ms.
- [Completion](../media/complete.png), [first purchase](../media/first-pick.png) and [remaining balance](../media/one-left.png) come from that session. The script checks the eight-coin reward and the one-coin balance after buying Sunwing.
- [Locked routes](../media/routes-locked.png) uses a fresh profile. [Unlocked routes](../media/routes.png), the hangar and the six-second silent climb clips use built-in sample saves to show the items in play. Change the fixture in the script to capture other equipment. No personal save is required.
- All captures use the game's own rendering at an 844 × 390 landscape viewport and double pixel density. The capture clock advances at 24 frames per second. Pickup randomness is fixed for repeatable timing.

After a change to prices, flight length, timing or menu controls, review the fixture, assertions and shot times in `scripts/capture.cjs`. Rebuild the site after refreshing the media.
