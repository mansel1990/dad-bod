# Dad Bod Declared: design system

The name is a cricket joke: a captain who declares has decided the innings is good enough. The app's job is to make sure the dad bod gets declared on Sanjay's terms.

## Logo

Three white stumps topped by a barbell instead of bails, on an amber rounded square. Files are in `app/assets/` (`logo-mark.svg` is the source).

## Colour

The colours come from the logo: amber, espresso and stump white. Dark mode is the default, because the app is used at 8:30 pm in a gym.

| Token | Dark | Light | Use |
| --- | --- | --- | --- |
| `background` | `#14100C` | `#FFF8EC` | Screen |
| `surface` | `#1F1912` | `#FFFFFF` | Cards |
| `raised` | `#2A221A` | `#FFF1D6` | Chips, inputs, set rows |
| `border` | `#3A2F24` | `#EADFCB` | Hairlines |
| `text` | `#FFF8EC` | `#2A1D12` | Main text |
| `textMuted` | `#B7A894` | `#7A6A55` | Secondary text |
| `accent` | `#F5B400` | `#F5B400` | The one primary action per screen, progress |
| `onAccent` | `#2A1D12` | `#2A1D12` | Text on amber |
| `danger` | `#FF6B5B` | `#D9412F` | Knee pain warnings, delete |
| `success` | `#4CD08A` | `#1F9D57` | Completed sets, done states |

Amber is reserved for the single main action on a screen. Nothing else on that screen is amber.

## Type

Poppins, as in AllSquare: 800 for headings, 600 for labels and buttons, 400 for body. Headings are large (28–34) and short.

## Shape and spacing

- Cards: 20 radius, 16–20 padding, no shadows; separated by colour, not lines.
- Main button: full width, 56 high, 16 radius, pinned to the bottom of the screen.
- Chips: pill shaped, used for picking numbers (effort, knee pain, sets).
- Spacing steps: 4, 8, 12, 16, 24, 32.

## Screen rules

1. Every screen has exactly one main action, shown as the amber bottom button. If a screen has no clear action, it shouldn't exist yet.
2. Show data only when it changes what to do next. "Last time: 20 kg × 10" belongs on the set logger because it sets today's weight. A chart of every session does not belong on Today.
3. Logging takes taps, not typing. Numbers are chips and steppers prefilled with the last value. The keyboard is only for optional notes.
4. Copy is short and a little cheeky, in the cricket voice ("Innings declared", "No-ball! Journal's empty").
5. Warnings appear only when they should change behaviour. A knee pain of 5 or more after a workout produces one line suggesting a lighter Tuesday.

## Screens and their one action

| Screen | Main action | Shown otherwise |
| --- | --- | --- |
| Sign in | Continue with Google | Logo, one line |
| Today | Whatever is next today: start workout → fill journal → log the weekend → done | Today's session name, time estimate, block outline |
| Workout | Log set, then Next | Demo video, cues, breathing, last time's weight, rest timer |
| Finish | Save innings | Effort 1–10 chips |
| Journal | Save journal | Energy, sleep, soreness, knee pain, note |
| Weekend | Save weekend | Matches, overs bowled, knee pain afterwards |
| Plan | Start this session (for the selected day) | The week strip and the selected day's exercises |
| Exercise | Close | Demo, cues, breathing, knee note |
| Me | Save reminders | Reminder times, body weight, sign out |
