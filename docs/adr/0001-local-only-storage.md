# 1. AirTime stores everything on the device

Date: 2026-12-02

Status: Accepted

## Context

The first prototype used Supabase for login, the database, and planned video storage. The free Supabase project paused after a period without activity, and the app could no longer log in or load data.

AirTime's core loop has three steps:

1. You clip single exercises out of workout videos saved from Instagram.
2. You combine the clips into routines.
3. You work through a routine at the gym, and you use a home screen widget to go to the next exercise.

None of these steps needs data to leave the phone. Other people will use AirTime, but each person needs only their own clips and routines.

## Decision

AirTime works fully offline and keeps all data on the device. AirTime has no backend, no accounts, and no cloud storage. Supabase is removed.

- Source videos are copied into AirTime's own storage when you pick them. A deleted video in Photos does not break your clips.
- Exercises, routines, and workout sessions live in a local SQLite database.
- The widget reads and changes the workout state through storage that the app and the widget share.

## Consequences

- AirTime needs no login screen, no auth code, and no server security rules.
- AirTime does not host videos that creators own. Each clip stays on the phone of the person who saved it.
- AirTime has no storage bill and no project that can pause.
- Your data does not move between devices. A new phone gets your data only through an iCloud device backup.
- Sharing routines with other people needs a new decision. One option is to share a reference to each clip: the Instagram URL plus start and end times.
