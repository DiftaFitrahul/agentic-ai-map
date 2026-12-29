CREATE TABLE "map_version" (
	"chat_id" text NOT NULL,
	"number" integer NOT NULL,
	"parent" integer NOT NULL,
	"map" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "map_version_chat_id_number_pk" PRIMARY KEY("chat_id","number")
);
--> statement-breakpoint
ALTER TABLE "chat" ADD COLUMN "current_map" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "map_version" ADD CONSTRAINT "map_version_chat_id_chat_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chat"("id") ON DELETE cascade ON UPDATE no action;