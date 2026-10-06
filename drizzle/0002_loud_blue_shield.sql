ALTER TABLE `event_submissions` ADD `tags` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `event_submissions` ADD `thumbnail_type` text DEFAULT 'preset' NOT NULL;--> statement-breakpoint
ALTER TABLE `event_submissions` ADD `thumbnail_value` text DEFAULT 'thumb-01' NOT NULL;