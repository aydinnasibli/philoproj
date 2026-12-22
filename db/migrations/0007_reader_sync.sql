CREATE TABLE "reader_books" (
	"user_id" text NOT NULL,
	"thinker" text NOT NULL,
	"book" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"chapter_title" text DEFAULT '' NOT NULL,
	"progress" real DEFAULT 0 NOT NULL,
	"place_at" timestamp with time zone,
	"chapters_read" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"saved" boolean DEFAULT false NOT NULL,
	"saved_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	CONSTRAINT "reader_books_user_id_thinker_book_pk" PRIMARY KEY("user_id","thinker","book")
);
--> statement-breakpoint
CREATE TABLE "reader_highlights" (
	"user_id" text NOT NULL,
	"id" text NOT NULL,
	"thinker" text NOT NULL,
	"book" text NOT NULL,
	"position" integer NOT NULL,
	"block" integer NOT NULL,
	"range_start" integer NOT NULL,
	"range_end" integer NOT NULL,
	"text" text NOT NULL,
	"note" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "reader_highlights_user_id_id_pk" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
ALTER TABLE "user_prefs" ADD COLUMN "reader" jsonb;--> statement-breakpoint
ALTER TABLE "user_prefs" ADD COLUMN "reader_at" timestamp with time zone;