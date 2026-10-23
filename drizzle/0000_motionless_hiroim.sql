CREATE TYPE "public"."assist_mode" AS ENUM('quiet', 'balanced', 'active');--> statement-breakpoint
CREATE TYPE "public"."category" AS ENUM('design', 'dev', 'study', 'meeting', 'errand', 'personal');--> statement-breakpoint
CREATE TYPE "public"."repeat" AS ENUM('none', 'daily', 'weekdays', 'weekly');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('student', 'designer', 'developer', 'freelancer', 'professional', 'personal');--> statement-breakpoint
CREATE TYPE "public"."source" AS ENUM('local', 'assistant', 'demo', 'ics');--> statement-breakpoint
CREATE TYPE "public"."status" AS ENUM('todo', 'doing', 'done');--> statement-breakpoint
CREATE TYPE "public"."theme" AS ENUM('light', 'dark', 'system');--> statement-breakpoint
CREATE TYPE "public"."widget_id" AS ENUM('timeline', 'priorities', 'reminder', 'habits', 'attention', 'capture');--> statement-breakpoint
CREATE TABLE "activity" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"at" text NOT NULL,
	"entity" varchar(30) NOT NULL,
	"entity_id" uuid NOT NULL,
	"title" varchar(256) NOT NULL,
	"action" varchar(20) NOT NULL,
	"field" varchar(64),
	"from" text,
	"to" text,
	"actor" varchar(30) NOT NULL,
	"revertible" boolean DEFAULT false,
	"reverted" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(256) NOT NULL,
	"start" text NOT NULL,
	"end" text NOT NULL,
	"kind" varchar(20) NOT NULL,
	"task_id" uuid,
	"repeat" "repeat" DEFAULT 'none',
	"notes" text,
	"source" "source" DEFAULT 'local',
	"demo" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"thread_id" varchar(128) NOT NULL,
	"role" varchar(20) NOT NULL,
	"text" text NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"proposal" jsonb,
	"proposal_state" varchar(20),
	"quick_replies" jsonb DEFAULT '[]',
	"demo" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(256),
	"body" text NOT NULL,
	"task_id" uuid,
	"event_id" uuid,
	"demo" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "reminders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(256) NOT NULL,
	"at" text NOT NULL,
	"lead_min" integer DEFAULT 10,
	"repeat" "repeat" DEFAULT 'none',
	"status" varchar(20) DEFAULT 'pending',
	"snooze_count" integer DEFAULT 0,
	"task_id" uuid,
	"source" "source" DEFAULT 'local',
	"demo" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(256) NOT NULL,
	"category" "category" DEFAULT 'personal',
	"priority" integer DEFAULT 2,
	"status" "status" DEFAULT 'todo',
	"due" text,
	"estimate_min" integer,
	"project" varchar(128),
	"external_ref" varchar(64),
	"notes" text NOT NULL,
	"postpone_count" integer DEFAULT 0,
	"source" "source" DEFAULT 'local',
	"demo" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"user_id" uuid
);
--> statement-breakpoint
CREATE TABLE "user_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"goals" jsonb DEFAULT '[]',
	"default_lead_min" integer DEFAULT 10,
	"browser_notifs" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(256),
	"role" "role" DEFAULT 'professional',
	"timezone" varchar(50),
	"work_start" integer DEFAULT 9,
	"work_end" integer DEFAULT 18,
	"mode" "assist_mode" DEFAULT 'balanced',
	"quiet_start" integer DEFAULT 22,
	"quiet_end" integer DEFAULT 7,
	"browser_notifs" boolean DEFAULT false,
	"default_lead_min" integer DEFAULT 10,
	"ai_use_notes" boolean DEFAULT false,
	"ai_use_tasks" boolean DEFAULT true,
	"approve_external" boolean DEFAULT true,
	"theme" "theme" DEFAULT 'system',
	"widgets" jsonb DEFAULT '[]',
	"demo" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;