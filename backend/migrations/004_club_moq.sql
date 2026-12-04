ALTER TABLE food_clubs
  ADD COLUMN IF NOT EXISTS farmer_id TEXT REFERENCES farmer_profiles(id),
  ADD COLUMN IF NOT EXISTS qty_per_member INT NOT NULL DEFAULT 1 CHECK (qty_per_member >= 1),
  ADD COLUMN IF NOT EXISTS moq_units INT;

UPDATE food_clubs fc
SET farmer_id = fo.farmer_id,
    moq_units = fo.moq
FROM farmer_offers fo
WHERE fo.product_id = fc.product_id
  AND fo.active
  AND fc.farmer_id IS NULL;
