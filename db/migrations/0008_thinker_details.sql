ALTER TABLE "philosopher_links" ADD COLUMN "nature" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "philosophers" ADD COLUMN "circa" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "philosophers" ADD COLUMN "other_names" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "texts" ADD COLUMN "author" text DEFAULT '' NOT NULL;