-- Runs once when the Postgres container is created.
-- A separate database for automated tests, so tests never touch real data.
CREATE DATABASE time_tracker_test;
