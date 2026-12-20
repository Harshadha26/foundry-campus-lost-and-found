-- ============================================================
-- FOUNDRY - Campus Lost & Found Platform
-- PostgreSQL / Supabase Database Schema
-- ============================================================

-- Optional: Enable pgcrypto if you want gen_random_uuid() later
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- TABLE: users
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(120) NOT NULL CHECK (char_length(trim(name)) >= 2),
    email           VARCHAR(255) NOT NULL UNIQUE,
    student_id      VARCHAR(60)  NOT NULL UNIQUE CHECK (char_length(trim(student_id)) >= 2),
    password_hash   TEXT         NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Case-insensitive uniqueness indexes for auth integrity
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower
    ON users (LOWER(email));

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_student_id_upper
    ON users (UPPER(student_id));

CREATE INDEX IF NOT EXISTS idx_users_name_lower
    ON users (LOWER(name));

-- ============================================================
-- TABLE: lost_items
-- ============================================================
CREATE TABLE IF NOT EXISTS lost_items (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_name       VARCHAR(160) NOT NULL CHECK (char_length(trim(item_name)) >= 2),
    category        VARCHAR(60)  NOT NULL CHECK (
                        category IN (
                            'Electronics',
                            'Books and Notes',
                            'ID Cards',
                            'Bags',
                            'Water Bottles',
                            'Accessories',
                            'Clothing',
                            'Keys',
                            'Other'
                        )
                    ),
    description     TEXT         NOT NULL CHECK (char_length(trim(description)) >= 10),
    image_url       TEXT         NOT NULL,
    lost_location   VARCHAR(160) NOT NULL CHECK (char_length(trim(lost_location)) >= 2),
    date_lost       DATE         NOT NULL,
    reward_amount   NUMERIC(10, 2) NULL CHECK (reward_amount IS NULL OR reward_amount >= 0),
    status          VARCHAR(20)  NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Recovered')),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Performance indexes for homepage search, filtering, and sorting
CREATE INDEX IF NOT EXISTS idx_lost_items_user_id
    ON lost_items (user_id);

CREATE INDEX IF NOT EXISTS idx_lost_items_status_created
    ON lost_items (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_lost_items_category
    ON lost_items (category);

CREATE INDEX IF NOT EXISTS idx_lost_items_location_lower
    ON lost_items (LOWER(lost_location));

CREATE INDEX IF NOT EXISTS idx_lost_items_date_lost
    ON lost_items (date_lost DESC);

CREATE INDEX IF NOT EXISTS idx_lost_items_reward
    ON lost_items (reward_amount DESC NULLS LAST);

-- ============================================================
-- Automatic updated_at trigger
-- ============================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_lost_items_updated_at ON lost_items;
CREATE TRIGGER trg_lost_items_updated_at
    BEFORE UPDATE ON lost_items
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();
