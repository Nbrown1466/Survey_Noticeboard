CREATE TABLE `event_submissions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`event_date` text NOT NULL,
	`event_time` text NOT NULL,
	`venue` text NOT NULL,
	`city` text DEFAULT 'València' NOT NULL,
	`genre` text NOT NULL,
	`event_url` text,
	`submitter_name` text NOT NULL,
	`submitter_email` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`reviewed_at` text
);
