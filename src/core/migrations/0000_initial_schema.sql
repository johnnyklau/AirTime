CREATE TABLE `entry` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`routine_id` integer NOT NULL,
	`exercise_id` integer NOT NULL,
	`position` integer NOT NULL,
	`sets` integer,
	`reps` integer,
	`hold_seconds` integer,
	FOREIGN KEY (`routine_id`) REFERENCES `routine`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`exercise_id`) REFERENCES `exercise`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "entry_sets_are_positive" CHECK("entry"."sets" > 0),
	CONSTRAINT "entry_reps_are_positive" CHECK("entry"."reps" > 0),
	CONSTRAINT "entry_hold_seconds_are_positive" CHECK("entry"."hold_seconds" > 0)
);
--> statement-breakpoint
CREATE INDEX `entry_exercise_id` ON `entry` (`exercise_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `entry_position_in_routine` ON `entry` (`routine_id`,`position`);--> statement-breakpoint
CREATE TABLE `exercise` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`source_video_id` integer,
	`clip_start_ms` integer,
	`clip_end_ms` integer,
	`photo_relative_path` text,
	FOREIGN KEY (`source_video_id`) REFERENCES `source_video`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "exercise_name_is_not_blank" CHECK(trim("exercise"."name") <> ''),
	CONSTRAINT "exercise_clip_is_complete" CHECK(("exercise"."source_video_id" IS NULL AND "exercise"."clip_start_ms" IS NULL AND "exercise"."clip_end_ms" IS NULL)
        OR ("exercise"."source_video_id" IS NOT NULL AND "exercise"."clip_start_ms" IS NOT NULL AND "exercise"."clip_end_ms" IS NOT NULL)),
	CONSTRAINT "exercise_clip_starts_before_end" CHECK("exercise"."clip_start_ms" >= 0 AND "exercise"."clip_start_ms" < "exercise"."clip_end_ms"),
	CONSTRAINT "exercise_has_clip_or_photo_not_both" CHECK("exercise"."source_video_id" IS NULL OR "exercise"."photo_relative_path" IS NULL),
	CONSTRAINT "exercise_photo_path_is_relative" CHECK("exercise"."photo_relative_path" NOT LIKE '/%' AND "exercise"."photo_relative_path" NOT LIKE 'file:%')
);
--> statement-breakpoint
CREATE INDEX `exercise_source_video_id` ON `exercise` (`source_video_id`);--> statement-breakpoint
CREATE TABLE `history_record` (
	`workout_id` text PRIMARY KEY NOT NULL,
	`started_at` integer NOT NULL,
	`routine_name` text NOT NULL,
	`entries_reached` integer NOT NULL,
	`entries_total` integer NOT NULL,
	`outcome` text NOT NULL,
	CONSTRAINT "history_record_outcome_is_known" CHECK("history_record"."outcome" IN ('finished', 'stopped_early')),
	CONSTRAINT "history_record_entries_reached_in_range" CHECK("history_record"."entries_reached" BETWEEN 1 AND "history_record"."entries_total"),
	CONSTRAINT "history_record_finished_reached_every_entry" CHECK("history_record"."outcome" <> 'finished' OR "history_record"."entries_reached" = "history_record"."entries_total")
);
--> statement-breakpoint
CREATE TABLE `routine` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	CONSTRAINT "routine_name_is_not_blank" CHECK(trim("routine"."name") <> '')
);
--> statement-breakpoint
CREATE TABLE `source_video` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`relative_path` text NOT NULL,
	`length_ms` integer NOT NULL,
	CONSTRAINT "source_video_path_is_relative" CHECK("source_video"."relative_path" NOT LIKE '/%' AND "source_video"."relative_path" NOT LIKE 'file:%'),
	CONSTRAINT "source_video_length_is_positive" CHECK("source_video"."length_ms" > 0)
);
