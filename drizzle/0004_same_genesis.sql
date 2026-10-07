CREATE TABLE `survey_responses` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`submission_token` text NOT NULL,
	`survey_version` integer DEFAULT 1 NOT NULL,
	`answers` text NOT NULL,
	`other_text` text DEFAULT '{}' NOT NULL,
	`started_at` text,
	`completed_at` text NOT NULL,
	`received_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `survey_responses_submission_token_unique` ON `survey_responses` (`submission_token`);--> statement-breakpoint
CREATE TABLE `survey_testers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`email` text NOT NULL,
	`interest` text NOT NULL,
	`consent_at` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `survey_testers_email_unique` ON `survey_testers` (`email`);