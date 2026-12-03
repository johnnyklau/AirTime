# 2. A Clip is a time range inside a Source Video

A Clip is a start time and an end time inside one stored Source Video, not a separate video file. The player seeks to the start and loops back at the end.

We chose this over cutting a new video file for each Clip because:

- Creators often show four or five exercises in one reel. A time range stores that reel once, however many Clips the user marks in it.
- The user can change a Clip's start or end later. A cut file would have to be cut again.
- AirTime needs no native video-cutting library. The React Native FFmpeg wrapper, `ffmpeg-kit`, was archived in 2025.

The cost is that a Clip cannot play without its Source Video. Deleting a Source Video in AirTime removes the video from every Exercise that uses one of its Clips, so AirTime warns the user first. Exporting or sharing a single Clip as a file would need a cutting step that AirTime does not have.
