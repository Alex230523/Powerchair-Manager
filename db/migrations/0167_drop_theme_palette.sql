-- 09/12/2026, design overhaul step 5 (docs/DESIGN.md): the four fixed palettes
-- are gone. Each club's choice was carried over to theme_accent by migration
-- 0163, and nothing reads theme_palette since then.
ALTER TABLE organization DROP COLUMN theme_palette;
