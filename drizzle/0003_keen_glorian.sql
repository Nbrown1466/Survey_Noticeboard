CREATE TABLE `opportunity_submissions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`category` text NOT NULL,
	`skills` text DEFAULT '[]' NOT NULL,
	`description` text NOT NULL,
	`contact` text NOT NULL,
	`compensation` text,
	`location` text DEFAULT 'València' NOT NULL,
	`availability` text,
	`deadline` text,
	`submitter_name` text NOT NULL,
	`submitter_email` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`reviewed_at` text
);
--> statement-breakpoint
CREATE INDEX `idx_opportunity_submissions_status_created_at` ON `opportunity_submissions` (`status`,`created_at`,`id`);
--> statement-breakpoint
PRAGMA optimize;
