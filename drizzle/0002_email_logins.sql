CREATE TABLE `email_logins` (
	`subject` text PRIMARY KEY NOT NULL,
	`member` text NOT NULL,
	FOREIGN KEY (`member`) REFERENCES `members`(`uid`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `email_logins_member_unique` ON `email_logins` (`member`);