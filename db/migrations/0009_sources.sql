ALTER TABLE "philosopher_links" ADD COLUMN "note" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "philosophers" ADD COLUMN "sources" jsonb DEFAULT '[]'::jsonb NOT NULL;