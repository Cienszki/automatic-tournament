ALTER TABLE "app"."prizes" ADD COLUMN "rule" jsonb;--> statement-breakpoint
ALTER TABLE "app"."prizes" ADD COLUMN "quantity" smallint;--> statement-breakpoint
ALTER TABLE "app"."prizes" ADD COLUMN "amount" integer;--> statement-breakpoint
ALTER TABLE "app"."prizes" ADD COLUMN "currency" text;--> statement-breakpoint
ALTER TABLE "app"."prizes" ADD COLUMN "image_url" text;--> statement-breakpoint
ALTER TABLE "app"."prizes" ADD COLUMN "winner_team_id" text;--> statement-breakpoint
ALTER TABLE "app"."prizes" ADD COLUMN "winner_steam_id64" text;--> statement-breakpoint
ALTER TABLE "app"."prizes" ADD COLUMN "winner_name" text;--> statement-breakpoint
ALTER TABLE "app"."prizes" ADD CONSTRAINT "prizes_winner_steam_id64_players_steam_id64_fk" FOREIGN KEY ("winner_steam_id64") REFERENCES "app"."players"("steam_id64") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."prizes" ADD CONSTRAINT "prizes_winner_team_fk" FOREIGN KEY ("tournament_id","winner_team_id") REFERENCES "app"."teams"("tournament_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."prizes" ADD CONSTRAINT "prizes_quantity_check" CHECK ("quantity" > 0);--> statement-breakpoint
ALTER TABLE "app"."prizes" ADD CONSTRAINT "prizes_money_check" CHECK (num_nonnulls("amount", "currency") in (0, 2) and "amount" > 0 and "currency" ~ '^[A-Z]{3}$');--> statement-breakpoint
ALTER TABLE "app"."prizes" ADD CONSTRAINT "prizes_one_winner_check" CHECK (num_nonnulls("winner_team_id", "winner_steam_id64", "winner_name") <= 1);