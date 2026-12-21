ALTER TABLE "philosophers" ADD COLUMN "wikidata_id" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "philosophers" ADD COLUMN "wikipedia_url" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "schools" ADD COLUMN "wikidata_id" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "schools" ADD COLUMN "wikipedia_url" text DEFAULT '' NOT NULL;