ALTER TABLE buyer_requests DROP CONSTRAINT IF EXISTS buyer_requests_status_check;
ALTER TABLE buyer_requests ADD CONSTRAINT buyer_requests_status_check CHECK (status IN ('pending','accepted','declined','dispatched','completed'));
