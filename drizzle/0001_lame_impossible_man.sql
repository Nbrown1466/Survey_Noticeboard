CREATE INDEX `idx_event_submissions_status_date_time` ON `event_submissions` (`status`,`event_date`,`event_time`);
PRAGMA optimize;
