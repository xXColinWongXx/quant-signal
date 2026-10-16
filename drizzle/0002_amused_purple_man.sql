CREATE TABLE "daily_prices" (
	"symbol" text NOT NULL,
	"date" date NOT NULL,
	"open" double precision,
	"high" double precision,
	"low" double precision,
	"close" double precision,
	"volume" double precision,
	"source" text NOT NULL,
	"adjustment" text NOT NULL,
	"fetched_at" timestamp with time zone NOT NULL,
	CONSTRAINT "daily_prices_symbol_date_pk" PRIMARY KEY("symbol","date")
);
--> statement-breakpoint
CREATE TABLE "market_refresh" (
	"symbol" text PRIMARY KEY NOT NULL,
	"lease_token" uuid,
	"lease_until" timestamp with time zone,
	"attempted_at" timestamp with time zone,
	"succeeded_at" timestamp with time zone,
	"reconciled_at" timestamp with time zone,
	"checked_through" date,
	"retry_after" timestamp with time zone,
	"error_code" text
);
--> statement-breakpoint
ALTER TABLE "stocks" ADD COLUMN "provider_symbol" text;--> statement-breakpoint
ALTER TABLE "stocks" ADD COLUMN "exchange" text;--> statement-breakpoint
ALTER TABLE "stocks" ADD COLUMN "mic" text;--> statement-breakpoint
ALTER TABLE "stocks" ADD COLUMN "currency" text;--> statement-breakpoint
ALTER TABLE "stocks" ADD COLUMN "timezone" text;--> statement-breakpoint
ALTER TABLE "stocks" ADD COLUMN "reference_updated_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "daily_prices" ADD CONSTRAINT "daily_prices_symbol_stocks_symbol_fk" FOREIGN KEY ("symbol") REFERENCES "public"."stocks"("symbol") ON DELETE restrict ON UPDATE cascade;