-- A publication used to copy the household's summary, tags and source, which hold the household's
-- own notes (members' names, dates, rating history, "to test"...). They are now written for other
-- households when publishing (PublicationText); clear them from the snapshots published before,
-- withdrawn ones included. search_vector is a generated column: PostgreSQL recomputes it.
update shared_recipe
set content = jsonb_set(content - 'summary' - 'source', '{tags}', '[]'::jsonb)
where content ? 'summary' or content ? 'source' or content -> 'tags' <> '[]'::jsonb;
