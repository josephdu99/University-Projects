-- AlterTable
ALTER TABLE "ClassSeries" ADD COLUMN     "bring" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "ClassTemplate" ADD COLUMN     "bring" TEXT[] DEFAULT ARRAY[]::TEXT[],
ALTER COLUMN "wear" SET DEFAULT '';

-- AlterTable
ALTER TABLE "DanceClass" ADD COLUMN     "bring" TEXT[] DEFAULT ARRAY[]::TEXT[];


-- Carry the old free-text "what to wear" over as list items: one per
-- sentence, each cut at a word boundary to 60 characters, at most 6.
UPDATE "DanceClass" SET "bring" = COALESCE((
  SELECT (array_agg(item ORDER BY n))[1:6] FROM (
    SELECT n, COALESCE(substring(t from '^(.{1,60})(\s|$)'), left(t, 60)) AS item
    FROM (
      SELECT n, btrim(btrim(part), '.') AS t
      FROM unnest(regexp_split_to_array("wear", '[.;!?\n]+\s*')) WITH ORDINALITY AS u(part, n)
    ) a
    WHERE t <> ''
  ) b
), ARRAY[]::TEXT[])
WHERE "wear" IS NOT NULL AND btrim("wear") <> '' AND cardinality("bring") = 0;

-- Carry the old free-text "what to wear" over as list items: one per
-- sentence, each cut at a word boundary to 60 characters, at most 6.
UPDATE "ClassSeries" SET "bring" = COALESCE((
  SELECT (array_agg(item ORDER BY n))[1:6] FROM (
    SELECT n, COALESCE(substring(t from '^(.{1,60})(\s|$)'), left(t, 60)) AS item
    FROM (
      SELECT n, btrim(btrim(part), '.') AS t
      FROM unnest(regexp_split_to_array("wear", '[.;!?\n]+\s*')) WITH ORDINALITY AS u(part, n)
    ) a
    WHERE t <> ''
  ) b
), ARRAY[]::TEXT[])
WHERE "wear" IS NOT NULL AND btrim("wear") <> '' AND cardinality("bring") = 0;

-- Carry the old free-text "what to wear" over as list items: one per
-- sentence, each cut at a word boundary to 60 characters, at most 6.
UPDATE "ClassTemplate" SET "bring" = COALESCE((
  SELECT (array_agg(item ORDER BY n))[1:6] FROM (
    SELECT n, COALESCE(substring(t from '^(.{1,60})(\s|$)'), left(t, 60)) AS item
    FROM (
      SELECT n, btrim(btrim(part), '.') AS t
      FROM unnest(regexp_split_to_array("wear", '[.;!?\n]+\s*')) WITH ORDINALITY AS u(part, n)
    ) a
    WHERE t <> ''
  ) b
), ARRAY[]::TEXT[])
WHERE "wear" IS NOT NULL AND btrim("wear") <> '' AND cardinality("bring") = 0;
