<div align="center">

<img src="assets/images/icon.png" width="96" alt="Gym Levelling app icon">

# Gym Levelling

**A personal fitness app that makes strength training feel like a game.**

Pick a quest, follow the animated demo, log your sets and level up.

![Expo SDK 54](https://img.shields.io/badge/Expo-SDK_54-000020?logo=expo&logoColor=white)
![React Native 0.81](https://img.shields.io/badge/React_Native-0.81-61DAFB?logo=react&logoColor=black)
![TypeScript 5.9](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Android](https://img.shields.io/badge/Platform-Android-3DDC84?logo=android&logoColor=white)
[![MIT licence](https://img.shields.io/badge/Licence-MIT-10b981)](LICENSE)

</div>

## Download

**[Download the latest APK](https://github.com/jasondhaki/gym-rpg-mvp/releases/latest)** for Android 7.0 or newer. Open the file on your phone and allow installs from your browser if Android asks.

## Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [How progress works](#how-progress-works)
- [Your data](#your-data)
- [Getting started](#getting-started)
- [Development](#development)
- [Licence](#licence)

## Screenshots

| Set up your profile | The Hub | Character sheet |
| :---: | :---: | :---: |
| <img src="docs/screenshots/setup.png" width="240" alt="Profile setup with name, age, weight, height and training focus"> | <img src="docs/screenshots/hub.png" width="240" alt="The Hub with level, rest shields and medals"> | <img src="docs/screenshots/stats.png" width="240" alt="Character sheet with body details and progress bars"> |
| Enter your details and choose a training focus | Your level, streak, rest shields and medals | Strength, endurance, volume and consistency |

| Daily quests | Inside a quest | Exercise guide |
| :---: | :---: | :---: |
| <img src="docs/screenshots/quests.png" width="240" alt="Daily quest board with today's XP boosts"> | <img src="docs/screenshots/quest.png" width="240" alt="A chest quest with its goal and exercise list"> | <img src="docs/screenshots/exercise.png" width="240" alt="Bench press demo with the worked muscles highlighted"> |
| XP boosts change daily with what you last trained | Finish five exercises to clear a quest | Animated demo with the worked muscles in green |

| Log your sets | Earn rewards | Training log |
| :---: | :---: | :---: |
| <img src="docs/screenshots/sets.png" width="240" alt="Logging weight and reps while the rest timer runs"> | <img src="docs/screenshots/reward.png" width="240" alt="Reward showing XP earned and a new record"> | <img src="docs/screenshots/log.png" width="240" alt="Training log grouped by day"> |
| Weight, reps, last time, best set and a rest timer | XP, new records and medals | Every finished exercise, grouped by day |

### Animated exercise demos

Every exercise has its own looping demo. Bright green marks the main muscles, and darker green the ones that help.

<p align="center">
  <img src="assets/exercises/lg_1.gif" width="200" alt="Back squat demo">
  <img src="assets/exercises/bk_2.gif" width="200" alt="Wide lat pulldown demo">
  <img src="assets/exercises/bi_1.gif" width="200" alt="Barbell curl demo">
</p>

## Features

**Training**

- **140 exercises** across chest, back, legs, shoulders, biceps, triceps and abs, each with a demo and step-by-step instructions
- **10 quests**, from full-body sessions to single muscle groups, matched to your training focus
- **Pick or swap exercises:** start from a suggested mix, swap any of them or show the full list
- **Set logging** in kilograms, filled in from last time, with your best set for comparison
- **Rest timer** that keeps the screen on and vibrates when it's time to go again

**Progress**

- **Levels, XP and medals** for the work you put in
- **Streaks** with three Rest Shields a week, so planned rest days don't cost you progress
- **Personal records** and a full training log. Mistyped an entry? Delete it
- **Resume later the same day:** leave halfway through an exercise and your sets are still there

## How progress works

| Rule | Detail |
| --- | --- |
| Clearing a quest | Each exercise is three sets, and five exercises clear a quest. You can log more after that, but they earn no XP |
| Earning XP | Each exercise pays once a day. XP never depends on the weight you enter |
| Daily boost | Boosts steer you through a push, pull, legs rotation and away from muscles you just trained |
| Streak bonus | From three days in a row, exercises pay 1.2x XP |
| Rest Shields | Use one on a rest day to protect your streak. They refill every Monday |

Your training focus decides which quests you see, and gives a small bonus:

| Focus | Built for | Bonus |
| --- | --- | --- |
| **Aesthetic** | Hypertrophy and symmetry | 5% more XP on every exercise |
| **Juggernaut** | Power and mass | 10% more XP and faster stat gains on strength exercises |
| **Athlete** | Endurance and agility | 10% more XP and faster stat gains on endurance exercises |

## Your data

The app works offline and needs no account. Your profile and training log are saved on your phone.

> [!WARNING]
> The app has no backup or export feature. Uninstalling it or clearing its data can permanently delete your progress. Installing a newer version over the old one keeps it.

## Getting started

You need [Node.js](https://nodejs.org) 20 or newer, and either an Android emulator or a phone with [Expo Go](https://expo.dev/go) for SDK 54.

```bash
git clone https://github.com/jasondhaki/gym-rpg-mvp.git
cd gym-rpg-mvp
npm install
npx expo start
```

Scan the QR code with your phone, or press `a` to open an Android emulator.

### Build an APK

Builds run on [EAS](https://docs.expo.dev/build/introduction/) and need a free Expo account. To build a fork, first delete `extra.eas.projectId` from `app.json` and run `npx eas-cli init` to link your own project.

```bash
npx eas-cli build --platform android --profile preview
```

## Development

### Tech stack

| Area | Tools |
| --- | --- |
| App | Expo 54, React Native 0.81, React 19, TypeScript |
| Navigation | Expo Router |
| Storage | AsyncStorage, on the device |
| Exercise demos | three.js, rendered in Chrome and encoded with ffmpeg |

### Checks

```bash
npm test            # game rules and save handling (needs Node 22 or newer)
npm run typecheck
npm run lint
```

### Project structure

```
app/                    Screens and navigation
assets/exercises/       Animated demo for each exercise
docs/screenshots/       Images used in this README
src/components/         Level-up window, error screens and loading screen
src/data/               Exercises, quests and medals
src/hooks/              Loading the current save
src/utils/              Game rules, XP boosts, saving and dates
tests/                  Checks for the game rules and saving
tools/exercise-gifs/    Generator for the exercise demos
```

### Re-rendering exercise demos

You need Chrome and [ffmpeg](https://ffmpeg.org) installed. Pass the IDs of the exercises you changed:

```bash
cd tools/exercise-gifs
npm install
npm run render -- ch_1,bk_2
```

## Licence

Released under the [MIT Licence](LICENSE). You can use, change and share the code if you keep the copyright notice.

The bundled fonts, Black Ops One and Space Mono, are under the [SIL Open Font License 1.1](https://openfontlicense.org).

---

<div align="center">

Developed by [Jason Dhaki](https://github.com/jasondhaki)

</div>
