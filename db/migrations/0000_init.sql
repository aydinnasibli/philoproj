CREATE TYPE "public"."content_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TYPE "public"."link_strength" AS ENUM('strong', 'medium', 'weak');--> statement-breakpoint
CREATE TYPE "public"."message_role" AS ENUM('user', 'assistant');--> statement-breakpoint
CREATE TYPE "public"."path_difficulty" AS ENUM('beginner', 'intermediate', 'advanced');--> statement-breakpoint
CREATE TYPE "public"."path_step_type" AS ENUM('philosopher', 'school', 'reading');--> statement-breakpoint
CREATE TYPE "public"."philosopher_link_type" AS ENUM('mentorship', 'influence');--> statement-breakpoint
CREATE TABLE "conversation_messages" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "conversation_messages_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"conversation_id" uuid NOT NULL,
	"role" "message_role" NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"philosopher_slug" text NOT NULL,
	"philosopher_name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "eras" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"start_year" integer,
	"end_year" integer,
	"description" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "eras_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "learning_path_steps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"path_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"type" "path_step_type" NOT NULL,
	"philosopher_id" uuid,
	"school_id" uuid,
	"reading_content" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learning_paths" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"status" "content_status" DEFAULT 'draft' NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"difficulty" "path_difficulty" DEFAULT 'beginner' NOT NULL,
	"estimated_minutes" integer DEFAULT 0 NOT NULL,
	"tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learning_paths_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"links" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"marginalia" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"pinned" boolean DEFAULT false NOT NULL,
	"word_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "path_completions" (
	"user_id" text NOT NULL,
	"path_id" uuid NOT NULL,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "path_completions_user_id_path_id_pk" PRIMARY KEY("user_id","path_id")
);
--> statement-breakpoint
CREATE TABLE "path_step_completions" (
	"user_id" text NOT NULL,
	"step_id" uuid NOT NULL,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "path_step_completions_user_id_step_id_pk" PRIMARY KEY("user_id","step_id")
);
--> statement-breakpoint
CREATE TABLE "philosopher_links" (
	"source_id" uuid NOT NULL,
	"target_id" uuid NOT NULL,
	"type" "philosopher_link_type" NOT NULL,
	"strength" "link_strength" DEFAULT 'strong' NOT NULL,
	CONSTRAINT "philosopher_links_source_id_target_id_type_pk" PRIMARY KEY("source_id","target_id","type"),
	CONSTRAINT "philosopher_links_no_self" CHECK ("philosopher_links"."source_id" <> "philosopher_links"."target_id")
);
--> statement-breakpoint
CREATE TABLE "philosopher_views" (
	"user_id" text NOT NULL,
	"philosopher_id" uuid NOT NULL,
	"view_count" integer DEFAULT 1 NOT NULL,
	"first_viewed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_viewed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "philosopher_views_user_id_philosopher_id_pk" PRIMARY KEY("user_id","philosopher_id")
);
--> statement-breakpoint
CREATE TABLE "philosophers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"status" "content_status" DEFAULT 'draft' NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"era_id" uuid,
	"birth_year" integer,
	"death_year" integer,
	"hook_quote" text DEFAULT '' NOT NULL,
	"core_branch" text DEFAULT '' NOT NULL,
	"network_x" real DEFAULT 50 NOT NULL,
	"network_y" real DEFAULT 50 NOT NULL,
	"short_summary" text DEFAULT '' NOT NULL,
	"full_biography" text DEFAULT '' NOT NULL,
	"avatar_url" text DEFAULT '' NOT NULL,
	"important_works" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"key_takeaways" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"primary_sources" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "philosophers_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "school_links" (
	"source_id" uuid NOT NULL,
	"target_id" uuid NOT NULL,
	CONSTRAINT "school_links_source_id_target_id_pk" PRIMARY KEY("source_id","target_id"),
	CONSTRAINT "school_links_no_self" CHECK ("school_links"."source_id" <> "school_links"."target_id")
);
--> statement-breakpoint
CREATE TABLE "school_members" (
	"school_id" uuid NOT NULL,
	"philosopher_id" uuid NOT NULL,
	"is_key_thinker" boolean DEFAULT false NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "school_members_school_id_philosopher_id_pk" PRIMARY KEY("school_id","philosopher_id")
);
--> statement-breakpoint
CREATE TABLE "schools" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"status" "content_status" DEFAULT 'draft' NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"era_range" text DEFAULT '' NOT NULL,
	"start_year" integer,
	"tagline" text DEFAULT '' NOT NULL,
	"network_x" real,
	"network_y" real,
	"description" text DEFAULT '' NOT NULL,
	"core_ideas" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "schools_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "user_prefs" (
	"user_id" text PRIMARY KEY NOT NULL,
	"theme" text DEFAULT 'system' NOT NULL,
	"sort" text DEFAULT 'newest' NOT NULL,
	"flat_cards" boolean DEFAULT false NOT NULL,
	"wc_goal" integer DEFAULT 200 NOT NULL,
	"custom_tags" jsonb DEFAULT '[]'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"username" text DEFAULT '' NOT NULL,
	"first_name" text DEFAULT '' NOT NULL,
	"last_name" text DEFAULT '' NOT NULL,
	"image_url" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "conversation_messages" ADD CONSTRAINT "conversation_messages_conversation_id_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_path_steps" ADD CONSTRAINT "learning_path_steps_path_id_learning_paths_id_fk" FOREIGN KEY ("path_id") REFERENCES "public"."learning_paths"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_path_steps" ADD CONSTRAINT "learning_path_steps_philosopher_id_philosophers_id_fk" FOREIGN KEY ("philosopher_id") REFERENCES "public"."philosophers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_path_steps" ADD CONSTRAINT "learning_path_steps_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "path_completions" ADD CONSTRAINT "path_completions_path_id_learning_paths_id_fk" FOREIGN KEY ("path_id") REFERENCES "public"."learning_paths"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "path_step_completions" ADD CONSTRAINT "path_step_completions_step_id_learning_path_steps_id_fk" FOREIGN KEY ("step_id") REFERENCES "public"."learning_path_steps"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "philosopher_links" ADD CONSTRAINT "philosopher_links_source_id_philosophers_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."philosophers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "philosopher_links" ADD CONSTRAINT "philosopher_links_target_id_philosophers_id_fk" FOREIGN KEY ("target_id") REFERENCES "public"."philosophers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "philosopher_views" ADD CONSTRAINT "philosopher_views_philosopher_id_philosophers_id_fk" FOREIGN KEY ("philosopher_id") REFERENCES "public"."philosophers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "philosophers" ADD CONSTRAINT "philosophers_era_id_eras_id_fk" FOREIGN KEY ("era_id") REFERENCES "public"."eras"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "school_links" ADD CONSTRAINT "school_links_source_id_schools_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "school_links" ADD CONSTRAINT "school_links_target_id_schools_id_fk" FOREIGN KEY ("target_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "school_members" ADD CONSTRAINT "school_members_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "school_members" ADD CONSTRAINT "school_members_philosopher_id_philosophers_id_fk" FOREIGN KEY ("philosopher_id") REFERENCES "public"."philosophers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "conversation_messages_conversation_id_id_index" ON "conversation_messages" USING btree ("conversation_id","id");--> statement-breakpoint
CREATE INDEX "conversations_user_id_updated_at_index" ON "conversations" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "learning_path_steps_path_id_position_index" ON "learning_path_steps" USING btree ("path_id","position");--> statement-breakpoint
CREATE INDEX "learning_paths_status_index" ON "learning_paths" USING btree ("status");--> statement-breakpoint
CREATE INDEX "notes_user_id_created_at_id_index" ON "notes" USING btree ("user_id","created_at","id");--> statement-breakpoint
CREATE INDEX "notes_user_id_word_count_id_index" ON "notes" USING btree ("user_id","word_count","id");--> statement-breakpoint
CREATE INDEX "notes_user_id_title_id_index" ON "notes" USING btree ("user_id","title","id");--> statement-breakpoint
CREATE INDEX "philosopher_links_target_id_index" ON "philosopher_links" USING btree ("target_id");--> statement-breakpoint
CREATE INDEX "philosophers_status_index" ON "philosophers" USING btree ("status");--> statement-breakpoint
CREATE INDEX "philosophers_era_id_index" ON "philosophers" USING btree ("era_id");--> statement-breakpoint
CREATE INDEX "school_links_target_id_index" ON "school_links" USING btree ("target_id");--> statement-breakpoint
CREATE INDEX "school_members_philosopher_id_index" ON "school_members" USING btree ("philosopher_id");--> statement-breakpoint
CREATE INDEX "schools_status_index" ON "schools" USING btree ("status");