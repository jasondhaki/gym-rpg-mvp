# Gym Levelling

A personal fitness app that keeps gym training fun. Pick a quest, log your sets, earn XP and level up.

## Features

- **Character setup:** enter your details and choose an archetype: Aesthetic, Juggernaut or Athlete. Edit them any time from the character sheet
- **10 quests**, from Push Day Alpha to Core Stability, matched to your archetype
- **140 exercises**, each with an animated demo, the muscles it works and step-by-step instructions
- **Set logging:** record weight and reps for each set, filled in from last time, with personal records and a training log. Delete a log entry if you mistyped it
- **Strength and Endurance stats** that grow with the exercises you complete
- **XP boosts that change daily**, steering you through a push, pull, legs rotation and away from muscles you just trained. A quest keeps its boost once you start it, and each exercise earns XP once a day
- **Daily streaks**, with three Rest Shields a week to log planned rest days
- **Levels and medals** for the work you put in
- **Works offline:** progress is saved on the phone, including half-finished workouts from the same day. There is no cloud backup, so uninstalling the app deletes it

## Tech stack

Expo 54, React Native 0.81, TypeScript, Expo Router, Reanimated and AsyncStorage.

## Getting started

You need Node.js 20 or newer, plus the Expo Go app or an emulator.

```bash
git clone https://github.com/jasondhaki/gym-rpg-mvp.git
cd gym-rpg-mvp
npm install
npx expo start
```

Scan the QR code with your phone, or press `a` for an Android emulator.

To build an installable Android APK with EAS:

```bash
npx eas-cli build --platform android --profile preview
```

## Checks

```bash
npm test            # game rules and save handling (needs Node 22 or newer)
npm run typecheck
npm run lint
```

## Project structure

```
app/              Screens: onboarding, hub, quest board, training log, workout and exercise
src/data/         Exercises, quests and badges
src/utils/        Saving, game rules, achievements and the XP boost
src/components/   Level-up window, error screens and splash screen
src/hooks/        Loading the current save
tests/            Checks for the game rules and saving
```
