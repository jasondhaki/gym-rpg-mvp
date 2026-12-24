# Gym Levelling

A mobile app that turns gym workouts into a role-playing game. Pick a quest, log your sets, earn XP and level up.

## Features

- **Character setup:** enter your details and choose an archetype: Aesthetic, Juggernaut or Athlete
- **10 quests**, from Push Day Alpha to Core Stability, matched to your archetype
- **140 exercises**, each with step-by-step instructions
- **Strength and Endurance stats** that grow with the exercises you complete
- **XP boosts that change daily**, steering you through a push, pull, legs rotation and away from muscles you just trained
- **Daily streaks**, with three Rest Shields a week to log planned rest days
- **Ranks and badges**, from Rookie Lifter to Apex Titan
- **Works offline:** progress is saved on the phone, including half-finished workouts from the same day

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

## Project structure

```
app/              Screens: onboarding, hub, quest board, workout and exercise
src/data/         Exercises, quests and badges
src/utils/        Saving, achievements and the XP boost rules
src/components/   XP bar, level-up window and splash screen
```
