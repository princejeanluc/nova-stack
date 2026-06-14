-- Runs once on first PostgreSQL container start
-- Prisma manages the schema via migrations; this just ensures extensions are available.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
