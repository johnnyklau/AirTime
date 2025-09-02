# AirTime - Fitness Tracking App

## Overview

AirTime is a React Native fitness tracking application built with Expo that helps users create custom workout routines and track their progress. The app's unique feature allows users to extract exercise clips from their phone's photo library (Instagram reels, TikTok videos, etc.) and incorporate them into personalized workout routines.

## What's different about AirTime?

To explain AirTime, I need to talk a bit about myself. I'm an avid Volleyball player, and I love to play the sport whenever I can. However, throughout the years, I've ended up with Jumpers Knee, preventing me from playing as much as I want and causing me pain with everyday movement such as going up and down stairs. 

I've gone to physio for a while now, and I have a wide repertoire of exercises that I follow. On top of this, I frequently download Instagram reels from creators who have combatted this issue before and have their own suggested exercises. With all of this, planning a workout can be quite confusing, especially when I only want to do one/two exercises from the creator's routine.

Here's where AirTime comes in. With its custom routine creation tool, you can cut and paste exercises from your phone's Photo Library and place them onto the app! This allows greater flexibility for the user, and meshes well with how modern users plan their gym routines. With how many videos fitness content creators post on Instagram reels and Tiktok, there are countless valuable exercises that the user might want to do themselves.

## Key Features

### Core Functionality
- **Custom Routine Creation**: Users can create personalized workout routines by combining exercises from various sources
- **Video Integration**: Cut and paste exercise clips directly from phone's photo library into workout routines
- **Progress Tracking**: Track sets, reps, weights, and personal records over time
- **Scheduled Routines**: Create multiple routines that fit different workout schedules
- **Smart Home Screen**: Automatically displays the next scheduled routine

### Widget Functionality
- **Interactive Widgets**: Users can interact with the app through home screen widgets
- **Quick Actions**: Simple click/skip functionality to navigate through exercises without opening the full app
- **Lazy User Optimization**: Designed for users who want minimal interaction during workouts

### Exercise Management
- **Photo Library Integration**: Browse and select exercise videos from phone storage
- **Exercise Library**: Store and organize personal collection of exercise clips
- **Flexible Routine Building**: Mix and match exercises from different sources and creators

## Technical Architecture

### Frontend Stack
- **React Native** - Core mobile framework
- **Expo SDK 50+** - Development platform and tooling
- **Expo Router** - File-based navigation system
- **Zustand** - Lightweight state management
- **TypeScript** - Type safety and developer experience

### Backend & Data
- **Supabase** - Backend-as-a-Service providing:
  - PostgreSQL database
  - User authentication
  - Real-time data synchronization
  - File storage for video clips
- **Cloudinary** - Video processing, compression, and CDN delivery

### Media & Storage
- **Expo AV** - Video playback and manipulation
- **Expo Media Library** - Access to device photo library
- **FFmpeg (expo-ffmpeg)** - Video compression before upload
- **Expo SQLite** - Local data caching for offline functionality
- **Expo SecureStore** - Secure credential storage
- **Expo FileSystem** - Local video file caching

### Device Integration
- **Expo Widgets** - Native widget development
- **React Native Widget Extension** - iOS/Android widget bridge
- **Expo Notifications** - Push notifications for workout reminders

### Additional Tools
- **React Hook Form** - Form handling for routine creation
- **Date-fns** - Date and time utilities for scheduling
- **Victory Native** or **Recharts** - Data visualization for progress tracking

## Data Models

### Core Entities
- **Users**: Authentication, profile data, preferences
- **Routines**: Collection of exercises with scheduling information
- **Exercises**: Individual exercise data with associated video clips
- **Progress Records**: Sets, reps, weights, timestamps, personal records
- **Schedules**: Routine scheduling and automation

### Key Relationships
- Users → Multiple Routines
- Routines → Multiple Exercises (ordered)
- Exercises → Video Files (stored in cloud)
- Users → Progress Records (time-series data)

## Backend Requirements

### API Endpoints
- User authentication and profile management
- CRUD operations for routines and exercises
- Video upload, processing, and retrieval
- Progress tracking and analytics
- Real-time data synchronization

### Media Handling
- Video compression and optimization
- Secure file upload and storage
- CDN delivery for fast video loading
- Local caching for offline access

### Performance Considerations
- Video metadata stored in database, files in cloud storage
- Progressive video loading and caching
- Efficient state management for real-time updates
- Widget data optimization for quick access

## Development Workflow

### Video Integration Process
1. User browses device photo library
2. Selects video containing desired exercise
3. App compresses video using FFmpeg
4. Uploads to cloud storage (Cloudinary)
5. Stores metadata and reference in database
6. Video becomes available in exercise library

### Widget Implementation
1. Widget displays current exercise information
2. User can mark exercise as complete or skip
3. Widget updates with next exercise
4. Full app syncs with widget state changes

## Future Considerations

### Scalability
- Video storage costs and optimization strategies
- Database performance with large exercise libraries
- Real-time sync performance across multiple devices

### Enhanced Features
- Social sharing of routines
- Community exercise library
- AI-powered routine suggestions
- Integration with wearable devices

## Getting Started

### Prerequisites
- Node.js 18+
- Expo CLI
- iOS Simulator or Android Emulator
- Supabase account
- Cloudinary account (for video processing)

### Installation
```bash
npm install -g @expo/cli
npx create-expo-app AirTime --template blank-typescript
cd AirTime
npm install
```

### Environment Setup
Required environment variables:
- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

This README provides comprehensive information for continuing development, including the app's purpose, technical architecture, and implementation details.