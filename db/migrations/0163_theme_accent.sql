-- 09/12/2026, design overhaul step 3 (docs/DESIGN.md): the club's own colour,
-- free instead of four fixed palettes. A lower-case #rrggbb code or nothing
-- (nothing = the neutral ink). Each club starts with the colour of the
-- palette it had chosen, so that no one sees their screens change without
-- having asked; a federation starts without one and chooses it in its
-- settings. theme_palette stays until the clean-up step (step 5).
ALTER TABLE organization
  ADD COLUMN theme_accent text CHECK (theme_accent ~ '^#[0-9a-f]{6}$');

UPDATE organization
SET theme_accent = CASE theme_palette
  WHEN 'night' THEN '#213c60'
  WHEN 'bordeaux' THEN '#592b41'
  WHEN 'aubergine' THEN '#40345e'
  WHEN 'brown' THEN '#4d3828'
END
WHERE kind = 'club';
