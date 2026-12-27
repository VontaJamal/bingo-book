-- An ID someone can say out loud: 5 letters and numbers, like K7M2Q.
-- No 0, 1, I, L or O, which look alike, and no other vowels or 3 and 4, so it hardly ever spells anything. lib/village.ts reads them.
CREATE FUNCTION "new_code"() RETURNS TEXT LANGUAGE plpgsql VOLATILE AS $$
DECLARE
  letters CONSTANT TEXT := 'BCDFGHJKMNPQRSTVWXZ256789';
  made TEXT;
BEGIN
  LOOP
    SELECT string_agg(substr(letters, 1 + floor(random() * length(letters))::int, 1), '') INTO made FROM generate_series(1, 5);
    -- Letters and numbers mixed, with never more than two letters in a row.
    CONTINUE WHEN made ~ '[A-Z]{3}' OR made !~ '[A-Z]' OR made !~ '[2-9]';
    -- Words that read rude without their vowels, also with a number for a letter, and numbers that mean something.
    CONTINUE WHEN translate(made, '256789', 'ZSGTBG') ~ 'FCK|FKN|FKC|FVK|SHT|CNT|CVNT|KNT|DCK|DKH|CCK|PSS|PVS|TTS|SLT|WHR|BTCH|NGR|NGG|FGT|FGG|RTRD|SPC|KKK|KYS|RPS|RPD|CVM|NZ|XXX' OR made ~ '88|69';
    -- The one the search box has as its example.
    CONTINUE WHEN made = 'K7M2Q' OR EXISTS (SELECT 1 FROM "user" WHERE "code" = made);
    RETURN made;
  END LOOP;
END $$;

ALTER TABLE "user" ALTER COLUMN "code" SET DEFAULT "new_code"();

-- One at a time, so each new one is checked against the ones before it.
DO $$
DECLARE
  someone TEXT;
BEGIN
  FOR someone IN SELECT "id" FROM "user" LOOP
    UPDATE "user" SET "code" = "new_code"() WHERE "id" = someone;
  END LOOP;
END $$;
