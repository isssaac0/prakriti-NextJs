-- wholesale (buyer) requests now carry a fulfilment stage the farmer can advance (0..6, same stages as orders)
ALTER TABLE buyer_requests ADD COLUMN IF NOT EXISTS stage INT NOT NULL DEFAULT 0 CHECK (stage BETWEEN 0 AND 6);
