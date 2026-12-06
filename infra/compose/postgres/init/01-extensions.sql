-- Runs once, the first time the Postgres volume is created.
-- Extensions used by StreamHub:
--   vector  : AI embeddings / semantic search (pgvector)
--   pg_trgm : fast fuzzy autocomplete
--   citext  : case-insensitive emails and handles
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS citext;

-- Separate database for automated tests, so tests never touch dev data.
CREATE DATABASE streamhub_test;
\connect streamhub_test
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS citext;
