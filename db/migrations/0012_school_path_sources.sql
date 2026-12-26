ALTER TABLE "learning_paths" ADD COLUMN "sources" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "schools" ADD COLUMN "sources" jsonb DEFAULT '[]'::jsonb NOT NULL;