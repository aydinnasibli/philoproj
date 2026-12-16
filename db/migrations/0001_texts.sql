CREATE TABLE "text_chapters" (
	"text_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"part" text DEFAULT '' NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"word_count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "text_chapters_text_id_position_pk" PRIMARY KEY("text_id","position")
);
--> statement-breakpoint
CREATE TABLE "texts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"philosopher_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"translator" text DEFAULT '' NOT NULL,
	"source_name" text DEFAULT '' NOT NULL,
	"source_url" text DEFAULT '' NOT NULL,
	"word_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "text_chapters" ADD CONSTRAINT "text_chapters_text_id_texts_id_fk" FOREIGN KEY ("text_id") REFERENCES "public"."texts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "texts" ADD CONSTRAINT "texts_philosopher_id_philosophers_id_fk" FOREIGN KEY ("philosopher_id") REFERENCES "public"."philosophers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "texts_philosopher_id_slug_index" ON "texts" USING btree ("philosopher_id","slug");