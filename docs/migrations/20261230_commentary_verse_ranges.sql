-- Commentary stores an inclusive verse range in start_verse/end_verse.
-- Apply once to databases that already have the commentary table.
ALTER TABLE commentary
	ADD CONSTRAINT commentary_valid_verse_range
	CHECK (start_verse >= 1 AND end_verse >= start_verse);

CREATE INDEX IF NOT EXISTS commentary_group_passage_range_idx
	ON commentary (group_id, book, chapter, start_verse, end_verse);
