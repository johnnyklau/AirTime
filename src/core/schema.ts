import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text, unique } from 'drizzle-orm/sqlite-core';

import type { ExerciseId } from './exercises';
import type { EntryId, RoutineId, Target } from './routines';
import type { SourceVideoId } from './source-videos';

export const sourceVideos = sqliteTable(
  'source_video',
  {
    id: integer('id').primaryKey({ autoIncrement: true }).$type<SourceVideoId>(),
    relativePath: text('relative_path').notNull(),
    lengthMs: integer('length_ms').notNull(),
  },
  (t) => [
    check(
      'source_video_path_is_relative',
      sql`${t.relativePath} NOT LIKE '/%' AND ${t.relativePath} NOT LIKE 'file:%'`,
    ),
    check('source_video_length_is_positive', sql`${t.lengthMs} > 0`),
  ],
);

export const exercises = sqliteTable(
  'exercise',
  {
    id: integer('id').primaryKey({ autoIncrement: true }).$type<ExerciseId>(),
    name: text('name').notNull(),
    notes: text('notes').notNull().default(''),
    sourceVideoId: integer('source_video_id')
      .$type<SourceVideoId>()
      .references(() => sourceVideos.id),
    clipStartMs: integer('clip_start_ms'),
    clipEndMs: integer('clip_end_ms'),
    photoRelativePath: text('photo_relative_path'),
  },
  (t) => [
    index('exercise_source_video_id').on(t.sourceVideoId),
    check('exercise_name_is_not_blank', sql`trim(${t.name}) <> ''`),
    check(
      'exercise_clip_is_complete',
      sql`(${t.sourceVideoId} IS NULL AND ${t.clipStartMs} IS NULL AND ${t.clipEndMs} IS NULL)
        OR (${t.sourceVideoId} IS NOT NULL AND ${t.clipStartMs} IS NOT NULL AND ${t.clipEndMs} IS NOT NULL)`,
    ),
    check(
      'exercise_clip_starts_before_end',
      sql`${t.clipStartMs} >= 0 AND ${t.clipStartMs} < ${t.clipEndMs}`,
    ),
    check(
      'exercise_has_clip_or_photo_not_both',
      sql`${t.sourceVideoId} IS NULL OR ${t.photoRelativePath} IS NULL`,
    ),
    check(
      'exercise_photo_path_is_relative',
      sql`${t.photoRelativePath} NOT LIKE '/%' AND ${t.photoRelativePath} NOT LIKE 'file:%'`,
    ),
  ],
);

export const routines = sqliteTable(
  'routine',
  {
    id: integer('id').primaryKey({ autoIncrement: true }).$type<RoutineId>(),
    name: text('name').notNull(),
  },
  (t) => [check('routine_name_is_not_blank', sql`trim(${t.name}) <> ''`)],
);

export const entries = sqliteTable(
  'entry',
  {
    id: integer('id').primaryKey({ autoIncrement: true }).$type<EntryId>(),
    routineId: integer('routine_id')
      .$type<RoutineId>()
      .notNull()
      .references(() => routines.id, { onDelete: 'cascade' }),
    exerciseId: integer('exercise_id')
      .$type<ExerciseId>()
      .notNull()
      .references(() => exercises.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    sets: integer('sets').$type<Target>(),
    reps: integer('reps').$type<Target>(),
    holdSeconds: integer('hold_seconds').$type<Target>(),
  },
  (t) => [
    unique('entry_position_in_routine').on(t.routineId, t.position),
    index('entry_exercise_id').on(t.exerciseId),
    check('entry_sets_are_positive', sql`${t.sets} > 0`),
    check('entry_reps_are_positive', sql`${t.reps} > 0`),
    check('entry_hold_seconds_are_positive', sql`${t.holdSeconds} > 0`),
  ],
);

export const historyRecords = sqliteTable(
  'history_record',
  {
    workoutId: text('workout_id').primaryKey(),
    startedAt: integer('started_at', { mode: 'timestamp_ms' }).notNull(),
    routineName: text('routine_name').notNull(),
    entriesReached: integer('entries_reached').notNull(),
    entriesTotal: integer('entries_total').notNull(),
    outcome: text('outcome', { enum: ['finished', 'stopped_early'] }).notNull(),
  },
  (t) => [
    check('history_record_outcome_is_known', sql`${t.outcome} IN ('finished', 'stopped_early')`),
    check(
      'history_record_entries_reached_in_range',
      sql`${t.entriesReached} BETWEEN 1 AND ${t.entriesTotal}`,
    ),
    check(
      'history_record_finished_reached_every_entry',
      sql`${t.outcome} <> 'finished' OR ${t.entriesReached} = ${t.entriesTotal}`,
    ),
  ],
);
