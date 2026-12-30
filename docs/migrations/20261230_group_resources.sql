CREATE TABLE IF NOT EXISTS group_resources (
	id UUID PRIMARY KEY,
	group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
	name TEXT NOT NULL,
	type TEXT NOT NULL CHECK (type IN ('file', 'folder')),
	parent_id UUID REFERENCES group_resources(id) ON DELETE CASCADE,
	content TEXT,
	mime_type TEXT,
	size INTEGER,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CHECK (
		(type = 'folder' AND content IS NULL AND mime_type IS NULL)
		OR
		(
			type = 'file'
			AND content IS NOT NULL
			AND mime_type IN ('application/pdf', 'text/markdown')
		)
	)
);

CREATE INDEX IF NOT EXISTS group_resources_group_parent_idx
	ON group_resources (group_id, parent_id, created_at DESC);
