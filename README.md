# Puksaan sa Paskuhan

May maiuwi ka sana.

A buildless Christmas party hub with six mystery rooms and a bonus room accessible through Game Master. Game names are fixed; settings, profiles and prizes can be customized in the browser.

## Hulog-Jolen race screen

Hulog-Jolen provides a launch screen for the requested [WaveSpeed Random Name Race](https://wavespeed.ai/free-tools/random-name-race) above winner assignment. **Open WaveSpeed race** opens the tool directly; **Load in this screen** attempts embedded viewing. Use **Full screen** to enlarge the race; **Exit full screen** or Esc returns to the game. **Winners & rounds** returns to manual award controls. Recording a result or changing rounds keeps the race iframe mounted so its input and race are retained. Leaving Hulog-Jolen or reloading the page reloads the external tool.

The tool requires internet access. It remains hosted by WaveSpeed; it is not copied into this package. Embedded loading was refused in the browser used for verification, while the direct page loaded successfully. Provider or browser restrictions can prevent embedding. **Open race in new tab** is available if embedding does not load. Race results are recorded manually in this app.

## Game Master

**Settings** opens a dashboard with one editor per game, plus Appearance & draw pool, Music & sound, and Backups & event tools. Each editor has labeled fields, a Save button, and Restore defaults. Changes are checked before saving.

- **Hulog-Jolen:** rounds, winners per round, repeat winners, and cash per winner.
- **Dahil May Isang Ikaw:** starting players (2–12), custom tile labels, X spotlight speed, and cash prize. Draw players or choose them manually.
- **May Sweldo o Wala!:** rounds (1–15), timer (0 hides it), role names, repeat participants, and cash prize. Roles are assigned manually for each round.
- **Hinahanap-Hanap Kita:** two team names, members per team (1–10), winning score (1–20), search words, automatic word advancement, and cash per member. Teams can be drawn or assigned manually.
- **Kwarta o Kahon:** guaranteed cash choice, box contents (1–60 boxes), and default turn priority. Edit amounts and quantities with row controls. Everyone active gets a turn; the turn order can be edited before play.
- **Dice, Dice Baby!:** players / die faces (2–12), finish level (1–20), winner count, and cash prize. Assign players to die faces manually or use the draw.
- **Secret Prize Room:** an ordered list of up to 100 cash or named prizes, with add, remove, and move controls. The Game Master assigns each winner after the physical name draw. Repeat wins can be allowed or prevented. The room remains hidden from the main screen.

All games have door-color, mechanics-visibility and custom-instruction options. Main rooms can be shown or hidden. Game titles have no editing field and configuration data cannot override them.

**Participants** supports editable names, animal avatars, icon uploads, adding participants, removing them from future selections, and restoring them. Removing someone retains their earnings and past results. Manual roster controls require distinct active participants.

## Saved games and prizes

An active playthrough keeps a copy of its rules. Changing settings does not invalidate its teams, X positions, box contents, results, or earnings. Start/restart that game to use changed rules. Replacing a running roster asks for confirmation before clearing that game's progress and awards. Other games stay saved.

Cash per winner and search words can be updated during play. Changing a payout affects future awards; editing a recorded result replaces it instead of adding duplicate credit. Named secret-room prizes are shown separately from cash and included in CSV exports.

The default setup retains the previous rules: 3 Hulog-Jolen rounds, 6-player pyramid, 3 manual bluff rounds, word search first to 3 with teams of 3, 16 boxes with guaranteed PHP 50, a six-player individual die race to Level 4, and the 13-prize physical draw totaling PHP 1,350 plus Minor 1, Minor 2 and Grand Prize.

## Appearance and audio

Edit the subheading, background, highlight color, suspense duration, animations and winner exclusion in Appearance & draw pool. Recorded winners are excluded from random draws by default; Reset pool includes active names again without removing earnings.

Five bundled instrumental Christmas tracks are available in the header and Game Master audio settings: Jingle Bells (cheerful), Evergreen Waltz (cozy), Snowfall Lullaby (gentle), Santa's Workshop (playful), and North Pole Mystery (suspenseful). Music and sound effects have separate volumes and enable controls. Preferences are remembered; browser autoplay rules may require a click to begin playback. The Jingle Bells arrangement and four original compositions use no external recordings or streaming services.

## Backups and validation

Profiles, game options, presentation settings, running game snapshots and results persist in localStorage. Download full backup also includes audio preferences. Restore accepts older event backups and keeps their recorded prizes. The app does not synchronize simultaneous devices. Event reset keeps profiles and custom setup while clearing progress and results.

Run `node --test tests/*.test.cjs`. Tests cover configurable rules, manual teams, payout corrections, state migration, settings bounds, saved-game snapshots and independent audio controls.

Serve `dist/` with a static server or deploy its contents to GitHub Pages. No package install, backend or external API is required. Preserve the existing storage keys when deploying updates so saved events remain available.
