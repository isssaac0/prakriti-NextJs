-- Prakriti schema. Money = NUMERIC(12,2). Timestamps = TIMESTAMPTZ (UTC).
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TYPE user_role AS ENUM ('CUSTOMER','SELLER','FARMER','ADMIN');
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL, email TEXT NOT NULL, password_hash TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'CUSTOMER',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','pending','suspended')),
  city TEXT, phone TEXT, email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_uq ON users (lower(email));
CREATE TABLE addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL, phone TEXT NOT NULL, line TEXT NOT NULL, city TEXT NOT NULL, state TEXT NOT NULL, pin TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX addresses_user_idx ON addresses(user_id);
CREATE TABLE password_reset_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE, expires_at TIMESTAMPTZ NOT NULL, used_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE email_verification_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE, expires_at TIMESTAMPTZ NOT NULL, used_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE categories (id TEXT PRIMARY KEY, en TEXT NOT NULL, hi TEXT, emoji TEXT);
CREATE TABLE seller_profiles (
  id TEXT PRIMARY KEY, user_id UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL, owner TEXT, city TEXT, state TEXT, since INT, hue TEXT, bio_en TEXT, bio_hi TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE farmer_profiles (
  id TEXT PRIMARY KEY, user_id UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL, village TEXT, state TEXT, acres INT, crops TEXT, since INT, hue TEXT, bio_en TEXT, bio_hi TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE products (
  id TEXT PRIMARY KEY, en TEXT NOT NULL, hi TEXT, category_id TEXT NOT NULL REFERENCES categories(id),
  price NUMERIC(12,2) NOT NULL CHECK (price > 0), unit TEXT NOT NULL, emoji TEXT,
  seller_id TEXT NOT NULL REFERENCES seller_profiles(id), origin TEXT, tags TEXT[] NOT NULL DEFAULT '{}',
  stock INT NOT NULL DEFAULT 0 CHECK (stock >= 0), badge TEXT, featured BOOLEAN NOT NULL DEFAULT FALSE,
  active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX products_cat_idx ON products(category_id);
CREATE INDEX products_seller_idx ON products(seller_id);
CREATE TABLE product_images (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE, url TEXT NOT NULL, position INT NOT NULL DEFAULT 0);
CREATE TABLE product_certifications (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE, name TEXT NOT NULL);
CREATE TABLE farmer_offers (
  product_id TEXT PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE, farmer_id TEXT NOT NULL REFERENCES farmer_profiles(id),
  price NUMERIC(12,2) NOT NULL CHECK (price > 0), moq INT NOT NULL CHECK (moq >= 1),
  days TEXT NOT NULL DEFAULT '3–5', stock INT NOT NULL DEFAULT 0 CHECK (stock >= 0), active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX farmer_offers_farmer_idx ON farmer_offers(farmer_id);
CREATE TABLE harvests (
  id TEXT PRIMARY KEY, farmer_id TEXT NOT NULL REFERENCES farmer_profiles(id), crop TEXT NOT NULL, qty INT NOT NULL CHECK (qty >= 0),
  price NUMERIC(12,2) NOT NULL, loc TEXT, status TEXT NOT NULL DEFAULT 'Ready', created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE buyer_requests (
  id TEXT PRIMARY KEY, farmer_id TEXT NOT NULL REFERENCES farmer_profiles(id), buyer TEXT NOT NULL, city TEXT, crop TEXT NOT NULL,
  qty INT NOT NULL, offer NUMERIC(12,2) NOT NULL, status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined'))
);
CREATE TABLE carts (user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, coupon_code TEXT, updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE cart_items (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE, line_key TEXT NOT NULL,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE, qty INT NOT NULL CHECK (qty > 0),
  mode TEXT NOT NULL DEFAULT 'retail' CHECK (mode IN ('retail','farmer')), farmer_id TEXT, club_id TEXT,
  PRIMARY KEY (user_id, line_key)
);
CREATE TABLE coupons (
  code TEXT PRIMARY KEY, type TEXT NOT NULL CHECK (type IN ('percent','flat','ship')),
  value NUMERIC(12,2) NOT NULL DEFAULT 0, max_discount NUMERIC(12,2) NOT NULL DEFAULT 0, min_purchase NUMERIC(12,2) NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE, expires_at TIMESTAMPTZ, usage_limit INT, per_user_limit INT NOT NULL DEFAULT 1,
  uses INT NOT NULL DEFAULT 0, owner_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  label_en TEXT, label_hi TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE coupon_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), code TEXT NOT NULL REFERENCES coupons(code),
  user_id UUID NOT NULL REFERENCES users(id), order_id TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX coupon_red_idx ON coupon_redemptions(code, user_id);
CREATE TABLE food_clubs (
  id TEXT PRIMARY KEY, product_id TEXT NOT NULL REFERENCES products(id), title_en TEXT NOT NULL, title_hi TEXT, area TEXT,
  host_user_id UUID REFERENCES users(id), host_name TEXT, target INT NOT NULL CHECK (target >= 2), price NUMERIC(12,2) NOT NULL CHECK (price > 0),
  members INT NOT NULL DEFAULT 0, closes_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','FILLED','SUCCESSFUL','FAILED','EXPIRED','CANCELLED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX clubs_status_idx ON food_clubs(status, closes_at);
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), purpose TEXT NOT NULL CHECK (purpose IN ('ORDER','CLUB','SUBSCRIPTION')),
  ref_id TEXT NOT NULL, user_id UUID NOT NULL REFERENCES users(id), amount NUMERIC(12,2) NOT NULL CHECK (amount > 0), currency TEXT NOT NULL DEFAULT 'INR',
  rz_order_id TEXT UNIQUE, rz_payment_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'CREATED' CHECK (status IN ('CREATED','PAID','FAILED','REFUNDED','PARTIALLY_REFUNDED')),
  method TEXT, failure_reason TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), verified_at TIMESTAMPTZ
);
CREATE INDEX payments_ref_idx ON payments(purpose, ref_id);
CREATE TABLE payment_events (event_id TEXT PRIMARY KEY, type TEXT NOT NULL, received_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), payment_id UUID NOT NULL REFERENCES payments(id), amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  rz_refund_id TEXT UNIQUE, status TEXT NOT NULL DEFAULT 'PROCESSED', reason TEXT, requested_by UUID REFERENCES users(id), created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE orders (
  id TEXT PRIMARY KEY, user_id UUID NOT NULL REFERENCES users(id),
  subtotal NUMERIC(12,2) NOT NULL, discount NUMERIC(12,2) NOT NULL DEFAULT 0, shipping NUMERIC(12,2) NOT NULL DEFAULT 0, total NUMERIC(12,2) NOT NULL,
  coupon_code TEXT, payment_method TEXT NOT NULL CHECK (payment_method IN ('COD','ONLINE')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending','awaiting','paid','failed','refunded')),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('AWAITING_PAYMENT','ACTIVE','CANCELLED')),
  address JSONB NOT NULL, city TEXT, rewards_granted BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX orders_user_idx ON orders(user_id, created_at DESC);
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id), name TEXT NOT NULL, qty INT NOT NULL CHECK (qty > 0), price NUMERIC(12,2) NOT NULL,
  mode TEXT NOT NULL DEFAULT 'retail', seller_id TEXT, farmer_id TEXT, moq INT, club_id TEXT, stage INT NOT NULL DEFAULT 0 CHECK (stage BETWEEN 0 AND 6)
);
CREATE INDEX order_items_order_idx ON order_items(order_id);
CREATE INDEX order_items_seller_idx ON order_items(seller_id);
CREATE INDEX order_items_farmer_idx ON order_items(farmer_id);
CREATE TABLE order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  order_item_id UUID REFERENCES order_items(id) ON DELETE CASCADE, stage INT NOT NULL, note TEXT,
  changed_by UUID REFERENCES users(id), created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE seller_settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), seller_id TEXT, farmer_id TEXT, order_item_id UUID NOT NULL UNIQUE REFERENCES order_items(id),
  gross NUMERIC(12,2) NOT NULL, commission NUMERIC(12,2) NOT NULL, net NUMERIC(12,2) NOT NULL, status TEXT NOT NULL DEFAULT 'PENDING', created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE club_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), club_id TEXT NOT NULL REFERENCES food_clubs(id), user_id UUID NOT NULL REFERENCES users(id),
  amount NUMERIC(12,2) NOT NULL, method TEXT, payment_id UUID REFERENCES payments(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','confirmed','credited','refunded','cancelled')),
  refund JSONB, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), paid_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX membership_live_uq ON club_memberships(club_id, user_id) WHERE status IN ('pending','active','confirmed','credited');
CREATE INDEX membership_user_idx ON club_memberships(user_id);
CREATE TABLE club_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES users(id), club_id TEXT REFERENCES food_clubs(id),
  type TEXT NOT NULL CHECK (type IN ('credit','refund')), amount NUMERIC(12,2) NOT NULL, ref TEXT, note TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX club_tx_user_idx ON club_transactions(user_id);
CREATE TABLE subscriptions (
  id TEXT PRIMARY KEY, user_id UUID NOT NULL REFERENCES users(id), dur_m INT NOT NULL, off INT NOT NULL, freq TEXT NOT NULL,
  deliveries INT NOT NULL, total NUMERIC(12,2) NOT NULL, per_delivery NUMERIC(12,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','paused','cancelled','payment_failed')),
  mandate JSONB, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX subs_user_idx ON subscriptions(user_id);
CREATE TABLE subscription_items (sub_id TEXT NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE, product_id TEXT NOT NULL REFERENCES products(id), qty INT NOT NULL CHECK (qty > 0), PRIMARY KEY (sub_id, product_id));
CREATE TABLE subscription_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), sub_id TEXT NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  payment_id UUID REFERENCES payments(id), amount NUMERIC(12,2) NOT NULL, status TEXT NOT NULL DEFAULT 'DUE', created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE user_rewards (user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, points INT NOT NULL DEFAULT 0 CHECK (points >= 0), spins INT NOT NULL DEFAULT 0 CHECK (spins >= 0), quiz_done BOOLEAN NOT NULL DEFAULT FALSE);
CREATE TABLE reward_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES users(id), kind TEXT NOT NULL CHECK (kind IN ('points','spin')),
  delta INT NOT NULL, reason TEXT NOT NULL, dedupe_key TEXT, meta JSONB, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX reward_tx_dedupe_uq ON reward_transactions(user_id, dedupe_key) WHERE dedupe_key IS NOT NULL;
CREATE TABLE challenges (id TEXT PRIMARY KEY, title_en TEXT NOT NULL, title_hi TEXT, points INT NOT NULL);
CREATE TABLE challenge_claims (user_id UUID NOT NULL REFERENCES users(id), challenge_id TEXT NOT NULL REFERENCES challenges(id), created_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (user_id, challenge_id));
CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID REFERENCES users(id), target_id TEXT NOT NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('seller','farmer')), rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5), text TEXT NOT NULL,
  author TEXT NOT NULL, city TEXT, verified BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX reviews_target_idx ON reviews(target_id);
CREATE UNIQUE INDEX reviews_user_target_uq ON reviews(user_id, target_id) WHERE user_id IS NOT NULL;
CREATE TABLE eco_contributions (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES users(id), kind TEXT NOT NULL, amount NUMERIC(10,3) NOT NULL, ref TEXT UNIQUE, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE admin_logs (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), admin_id UUID REFERENCES users(id), action TEXT NOT NULL, target TEXT, meta JSONB, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE platform_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
INSERT INTO platform_settings VALUES ('commission_pct','8'),('free_shipping_min','499'),('shipping_fee','49');
