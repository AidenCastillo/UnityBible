ALTER TABLE group_posts
	ADD COLUMN IF NOT EXISTS poll_question TEXT,
	ADD COLUMN IF NOT EXISTS poll_options_json TEXT;

CREATE TABLE IF NOT EXISTS group_post_poll_votes (
	id UUID PRIMARY KEY,
	group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
	post_id UUID NOT NULL REFERENCES group_posts(id) ON DELETE CASCADE,
	user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	option_index INTEGER NOT NULL CHECK (option_index >= 0),
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	UNIQUE (post_id, user_id)
);

CREATE INDEX IF NOT EXISTS group_post_poll_votes_group_idx
	ON group_post_poll_votes (group_id, post_id);
