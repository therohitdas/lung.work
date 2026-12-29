---
name: lung-work
description: Give someone a playable lung.work link for a breathing game, a specific paced breathing timer or a custom rhythm. Use for requests to play or share a breathing exercise, including box breathing and short daily breathwork breaks.
---

# Give a lung.work flight link

Return one descriptive Markdown link and a short explanation of timing. The link opens a preview in the browser. The player turns their phone sideways and presses Start. No download, microphone, login or API key is needed.

For a quick break without other preferences, offer [Fly with Kito for one minute](https://lung.work/play/?preset=easy). Inhale for 4 seconds and exhale for 6, repeated six times without holds. Players can ignore the timer and stop whenever they need to. Treat this as a game, never a diagnosis or a check on breathing technique.

## Presets

| Link | Inhale / hold / exhale / rest in seconds | Rounds | Time |
| --- | --- | --- | --- |
| [Easy](https://lung.work/play/?preset=easy) | 4 / 0 / 6 / 0 | 6 | 1:00 |
| [Box](https://lung.work/play/?preset=box) | 4 / 4 / 4 / 4 | 4 | 1:04 |
| [4–7–8](https://lung.work/play/?preset=478) | 4 / 7 / 8 / 0 | 4 | 1:16 |
| [GRC](https://lung.work/play/?preset=grc) | 5 / 3 / 5 / 2 | 8 | 2:00 |
| [Even](https://lung.work/play/?preset=even) | 5 / 0 / 5 / 0 | 30 | 5:00 |
| [6–6–9](https://lung.work/play/?preset=669) | 6 / 6 / 9 / 0 | 15 | 5:15 |

Append `&rounds=12` to change the round count. For example, [two minutes of Easy](https://lung.work/play/?preset=easy&rounds=12).

## Custom timing

Use [this example](https://lung.work/play/?inhale=3.5&hold=0&exhale=4&rest=0&rounds=8) as a template. Supply either a preset or individual phases. Inhale and exhale are required for custom patterns, from 0.5 to 30 seconds each. Hold after inhaling and rest after exhaling each default to zero and can go up to 30 seconds. Use half-second increments. Rounds must be a whole number from 1 to 100, default 6 for custom patterns.

Multiply the sum of the phases by the round count. The three-second countdown is separate. If a requested duration cannot fit whole rounds, give the closest duration and label it accurately. Preserve the requested rhythm.

Append `&mute=1` for silence and `&night=1` for red night mode if requested. These switches apply to the current visit.

Only put public timing and display options in a URL. Omit names, symptoms and private notes. If the user wants to experiment, link to the [routine editor](https://lung.work/play/#custom). See [breathing safety](https://lung.work/safety/) and the [link reference](https://lung.work/agents/).
