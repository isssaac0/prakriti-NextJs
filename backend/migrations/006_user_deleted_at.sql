ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

UPDATE users u
SET
  deleted_at = COALESCE(u.deleted_at, now()),
  name = COALESCE(
    NULLIF(
      (SELECT o.address->>'name' FROM orders o WHERE o.user_id = u.id AND o.address->>'name' IS NOT NULL ORDER BY o.created_at DESC LIMIT 1),
      ''
    ),
    u.name
  )
WHERE u.email LIKE 'deleted-%@deleted.prakriti.local';
