CREATE TABLE `visits` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`at` integer NOT NULL,
	`site` text NOT NULL,
	`path` text NOT NULL,
	`referrer` text,
	`ip` text NOT NULL,
	`user_agent` text,
	`bot` integer DEFAULT false NOT NULL,
	`me` integer DEFAULT false NOT NULL,
	`country` text,
	`region` text,
	`city` text,
	`geo_at` integer
);
--> statement-breakpoint
CREATE INDEX `visits_at_idx` ON `visits` (`at`);--> statement-breakpoint
CREATE INDEX `visits_ip_idx` ON `visits` (`ip`);