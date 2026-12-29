# Kito’s flight invitations

Android reminders are optional. They work offline. The browser game saves its own progress and leaves scheduling to the Android app.

| Suggested local time | Notification title | Message |
| --- | --- | --- |
| 09:00 | Kito’s at the window | Morning flight? The windmills are turning. |
| 13:00 | Kito packed a snack | A quick lap before you get back to it? |
| 17:00 | Take Kito out for a flight? | A few minutes in the clouds before dinner. |
| 21:00 | One last flight with Kito? | A quiet lap before bed. |

These times are editable suggestions. Each invitation uses the actual time of delivery to choose its greeting. The app never reads Instagram, the device’s usage history, contacts or location.

- **Fly now** opens the pinned routine with its regular countdown. A tap on the card does the same thing. An active flight keeps its place.
- **Later** schedules a single follow-up in about 20 minutes. This option is available once per day, provided the new time is before 22:00.

## Timing and quiet hours

- Choose one to four times, at least 60 minutes apart, between 08:00 and 21:59. New installs start with reminders off. The previous beta’s daytime reminder migrates as a single slot. An old time inside quiet hours is disabled.
- Quiet hours run from 22:00 through 07:59 in the phone’s time zone. The receiver checks the actual delivery time and discards a request that is at least an hour late. Each card expires after 45 minutes or at 22:00, whichever comes first.
- At most four automatic invitations can appear per local day, plus one explicitly requested follow-up. Automatic invitations are spaced by at least an hour. Kito stays quiet during an active flight and for 90 minutes after a completion. A successful flight cancels a pending snooze.
- The preview button posts a real card when enabled and permitted. A preview respects quiet hours and an active flight. It does not consume an automatic slot. Its buttons work, including the daily snooze.
- [ReminderPlan.java](../android/src/work/lung/beta/ReminderPlan.java) computes the next slot using the current calendar date and time zone. [Reminder.java](../android/src/work/lung/beta/Reminder.java) uses a single outstanding inexact alarm. Reboot, app update, clock or time zone changes, and changes to notification blocking recompute the schedule. Opening the app also refreshes it. [Android alarm scheduling](https://developer.android.com/develop/background-work/services/alarms) · [Notification block changes](https://developer.android.com/reference/android/app/NotificationManager#ACTION_APP_BLOCK_STATE_CHANGED)
- Android can delay inexact alarms, especially under battery restrictions. After a force stop, reopen the app to restart scheduling. Android 13 and newer ask for notification permission when enabling reminders. [Runtime permission](https://developer.android.com/develop/ui/compose/notifications/notification-permission)

## Local adaptation

Learning is optional. When enabled, the app associates a completed flight with the nearest chosen slot within 75 minutes. It takes the first such completion per slot per local date. After three different dates, the slot shifts toward the median completion time from the last 14 days. The change is capped at 30 minutes in either direction, with the same quiet hours and one-hour separation. A tightly spaced pair of slots shares the available gap.

For example, a 09:00 reminder with completions at 09:18, 09:22 and 09:40 on different dates moves to 09:22. The selected time remains 09:00, so turning off learning restores it.

The app’s private `timer` preferences hold the selected times, delivery counters, snooze state, last completion time, and optional learning samples. Older samples are ignored after 14 days and removed when another completion is logged. Disabling reminders, disabling learning or editing the times clears the samples. No account or server is involved.

## Notification sound

[Listen to the Jelly ping](../android/res/raw/flight_ping.wav). The two overlapping game effects last about 0.69 seconds. Rebuild the WAV with Node and ffmpeg from the repository root.

```sh
node android/notification-sound.cjs
```

The existing `flight` channel preserves Android’s saved sound and importance choices. New channels use the bundled ping by its stable resource name. A previous install may keep its earlier channel sound. The in-game mute control affects game playback. Android’s notification channel settings control the reminder sound, subject to system volume and Do Not Disturb. [Android notification channels](https://developer.android.com/develop/ui/compose/notifications/channels) · [Named Android resources](https://developer.android.com/reference/android/content/ContentResolver#openInputStream(android.net.Uri))

## Integration

[MainActivity.java](../android/src/work/lung/beta/MainActivity.java) exposes the bridge as `window.Pilot` inside the packaged WebView. Notification actions use immutable pending intents and a per-card token. Activity launches wait for both the foreground lifecycle and JavaScript readiness. [Android notification actions](https://developer.android.com/develop/ui/compose/notifications/create-notification)

| Bridge | Behavior |
| --- | --- |
| `JSON.parse(Pilot.reminders())` | Returns `enabled`, `allowed`, `times`, `adaptive`, `effective` and `next`. Times are local minutes after midnight. The next target is Unix milliseconds or zero. |
| `Pilot.setReminders(on, JSON.stringify(times), adaptive)` | Requests permission where needed and reports the result through `window.reminderStatus(ok)`. |
| `Pilot.notificationSettings()` | Opens app or channel settings. |
| `Pilot.testReminder()` | Returns whether a preview was submitted. |
| `Pilot.ready()` | Call after defining `window.flyFromReminder()`. |
| `Pilot.awake(on)` | Tracks active playback and keeps the display awake. |
| `Pilot.completed()` | Applies cooldown, cancels snooze and updates optional learning. |

Run deterministic schedule tests with JDK 17 from the repository root.

```sh
classes=$(mktemp -d)
javac --release 11 -d "$classes" android/src/work/lung/beta/ReminderPlan.java tests/ReminderPlanTest.java
java -cp "$classes" work.lung.beta.ReminderPlanTest
```

For a physical-device check, try permission denial and recovery, open a test card while the app is backgrounded, then test Later. Verify system sound, a real alarm after reboot, a time-zone change and an upgrade over an existing install. Calendar tests cannot establish device-specific notification latency or audible volume.
