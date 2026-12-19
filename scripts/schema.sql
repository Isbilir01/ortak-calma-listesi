BEGIN;

CREATE TABLE IF NOT EXISTS users (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rooms (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    owner_id INTEGER NOT NULL REFERENCES users(id),
    join_code VARCHAR(12) UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS room_members (
    room_id INTEGER REFERENCES rooms(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (room_id, user_id)
);

CREATE TABLE IF NOT EXISTS tracks (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    provider VARCHAR(30) NOT NULL,
    external_id VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    artist VARCHAR(255) NOT NULL,
    album_cover TEXT,
    duration_ms INTEGER CHECK (duration_ms > 0),
    UNIQUE (provider, external_id)
);

CREATE TABLE IF NOT EXISTS suggestions (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    room_id INTEGER NOT NULL,
    track_id INTEGER NOT NULL REFERENCES tracks(id),
    suggested_by INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (room_id, track_id),
    UNIQUE (room_id, id),
    FOREIGN KEY (room_id, suggested_by)
        REFERENCES room_members(room_id, user_id)
        ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS votes (
    suggestion_id INTEGER NOT NULL,
    room_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (suggestion_id, user_id),
    FOREIGN KEY (room_id, suggestion_id)
        REFERENCES suggestions(room_id, id)
        ON DELETE CASCADE,
    FOREIGN KEY (room_id, user_id)
        REFERENCES room_members(room_id, user_id)
        ON DELETE CASCADE
);
ALTER TABLE tracks
ADD COLUMN IF NOT EXISTS store_url TEXT;

ALTER TABLE rooms
ADD COLUMN IF NOT EXISTS playlist_version BIGINT NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION bump_playlist_version()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        UPDATE rooms
        SET playlist_version = playlist_version + 1
        WHERE id = OLD.room_id;

        RETURN OLD;
    END IF;

    UPDATE rooms
    SET playlist_version = playlist_version + 1
    WHERE id = NEW.room_id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS suggestions_version_trigger ON suggestions;

CREATE TRIGGER suggestions_version_trigger
AFTER INSERT OR DELETE ON suggestions
FOR EACH ROW EXECUTE FUNCTION bump_playlist_version();

DROP TRIGGER IF EXISTS votes_version_trigger ON votes;

CREATE TRIGGER votes_version_trigger
AFTER INSERT OR DELETE ON votes
FOR EACH ROW EXECUTE FUNCTION bump_playlist_version();
COMMIT;