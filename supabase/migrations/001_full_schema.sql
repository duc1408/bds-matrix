-- ============================================
-- BDS MATRIX V1 — Full Database Schema
-- Run this in Supabase SQL Editor
-- ============================================

-- 1. Users table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone       VARCHAR(15) NOT NULL UNIQUE,
  name        VARCHAR(100) NOT NULL,
  role        VARCHAR(10) NOT NULL DEFAULT 'sale' CHECK (role IN ('sale', 'admin')),
  avatar_url  TEXT,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_phone ON public.users(phone);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);

-- 2. Listings table
CREATE TABLE IF NOT EXISTS public.listings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title           VARCHAR(200) NOT NULL,
  address         TEXT NOT NULL,
  area_district   VARCHAR(100) NOT NULL,
  price           BIGINT NOT NULL,
  area_sqm        DECIMAL(10,2) NOT NULL,
  commission_rate DECIMAL(5,2) NOT NULL,
  status          VARCHAR(20) NOT NULL DEFAULT 'available'
                  CHECK (status IN ('available', 'locked', 'sold')),
  legal_status    VARCHAR(50),
  description     TEXT,
  floors          SMALLINT,
  bedrooms        SMALLINT,
  direction       VARCHAR(20),
  created_by      UUID NOT NULL REFERENCES public.users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_listings_status ON public.listings(status);
CREATE INDEX IF NOT EXISTS idx_listings_district ON public.listings(area_district);
CREATE INDEX IF NOT EXISTS idx_listings_price ON public.listings(price);
CREATE INDEX IF NOT EXISTS idx_listings_area ON public.listings(area_sqm);
CREATE INDEX IF NOT EXISTS idx_listings_created ON public.listings(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_filter ON public.listings(status, area_district, price);

-- 3. Listing images table
CREATE TABLE IF NOT EXISTS public.listing_images (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id    UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  storage_path  TEXT NOT NULL,
  original_name VARCHAR(255),
  display_order SMALLINT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_images_listing ON public.listing_images(listing_id, display_order);

-- 4. Claims table (chống trùng khách)
CREATE TABLE IF NOT EXISTS public.claims (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id  UUID NOT NULL REFERENCES public.listings(id),
  user_id     UUID NOT NULL REFERENCES public.users(id),
  phone_last4 CHAR(4) NOT NULL,
  status      VARCHAR(20) NOT NULL DEFAULT 'active'
              CHECK (status IN ('active', 'expired', 'converted')),
  claimed_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expired_at  TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_claims_unique_active
  ON public.claims(listing_id, phone_last4)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_claims_user ON public.claims(user_id, status);
CREATE INDEX IF NOT EXISTS idx_claims_expiry ON public.claims(expired_at) WHERE status = 'active';

-- 5. Locks table
CREATE TABLE IF NOT EXISTS public.locks (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id    UUID NOT NULL REFERENCES public.listings(id),
  user_id       UUID NOT NULL REFERENCES public.users(id),
  status        VARCHAR(20) NOT NULL DEFAULT 'active'
                CHECK (status IN ('active', 'released', 'expired', 'force_unlocked')),
  locked_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at    TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '48 hours'),
  unlocked_at   TIMESTAMPTZ,
  unlock_reason VARCHAR(100),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_locks_listing ON public.locks(listing_id) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_locks_expiry ON public.locks(expires_at) WHERE status = 'active';

-- 6. Audit logs table (IMMUTABLE)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type   VARCHAR(50) NOT NULL,
  entity_id     UUID NOT NULL,
  user_id       UUID NOT NULL REFERENCES public.users(id),
  action        VARCHAR(50) NOT NULL,
  field_changed VARCHAR(100),
  old_value     TEXT,
  new_value     TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_entity ON public.audit_logs(entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_user ON public.audit_logs(user_id, created_at DESC);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Users: everyone can read, only own profile can update
CREATE POLICY "users_select" ON public.users FOR SELECT USING (true);
CREATE POLICY "users_insert" ON public.users FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "users_update" ON public.users FOR UPDATE USING (auth.uid() = id);

-- Listings: everyone reads, only admin writes
CREATE POLICY "listings_select" ON public.listings FOR SELECT USING (true);
CREATE POLICY "listings_insert" ON public.listings FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
);
CREATE POLICY "listings_update" ON public.listings FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
);
CREATE POLICY "listings_delete" ON public.listings FOR DELETE USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
);

-- Listing images: everyone reads, only admin writes
CREATE POLICY "images_select" ON public.listing_images FOR SELECT USING (true);
CREATE POLICY "images_insert" ON public.listing_images FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
);
CREATE POLICY "images_delete" ON public.listing_images FOR DELETE USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
);

-- Claims: everyone reads, authenticated users can create
CREATE POLICY "claims_select" ON public.claims FOR SELECT USING (true);
CREATE POLICY "claims_insert" ON public.claims FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Locks: everyone reads, authenticated users can create
CREATE POLICY "locks_select" ON public.locks FOR SELECT USING (true);
CREATE POLICY "locks_insert" ON public.locks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "locks_update" ON public.locks FOR UPDATE USING (
  auth.uid() = user_id OR
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
);

-- Audit logs: everyone reads, NO update/delete (immutable)
CREATE POLICY "audit_select" ON public.audit_logs FOR SELECT USING (true);
CREATE POLICY "audit_insert" ON public.audit_logs FOR INSERT WITH CHECK (true);

-- ============================================
-- TRIGGERS (Auto Audit Trail)
-- ============================================

CREATE OR REPLACE FUNCTION public.fn_listing_audit()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.price IS DISTINCT FROM NEW.price THEN
    INSERT INTO public.audit_logs (entity_type, entity_id, user_id, action, field_changed, old_value, new_value)
    VALUES ('listing', NEW.id, auth.uid(), 'update', 'price', OLD.price::TEXT, NEW.price::TEXT);
  END IF;

  IF OLD.commission_rate IS DISTINCT FROM NEW.commission_rate THEN
    INSERT INTO public.audit_logs (entity_type, entity_id, user_id, action, field_changed, old_value, new_value)
    VALUES ('listing', NEW.id, auth.uid(), 'update', 'commission_rate', OLD.commission_rate::TEXT, NEW.commission_rate::TEXT);
  END IF;

  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.audit_logs (entity_type, entity_id, user_id, action, field_changed, old_value, new_value)
    VALUES ('listing', NEW.id, auth.uid(), 'update', 'status', OLD.status, NEW.status);
  END IF;

  IF OLD.title IS DISTINCT FROM NEW.title THEN
    INSERT INTO public.audit_logs (entity_type, entity_id, user_id, action, field_changed, old_value, new_value)
    VALUES ('listing', NEW.id, auth.uid(), 'update', 'title', OLD.title, NEW.title);
  END IF;

  IF OLD.description IS DISTINCT FROM NEW.description THEN
    INSERT INTO public.audit_logs (entity_type, entity_id, user_id, action, field_changed, old_value, new_value)
    VALUES ('listing', NEW.id, auth.uid(), 'update', 'description', LEFT(OLD.description, 100), LEFT(NEW.description, 100));
  END IF;

  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_listing_audit ON public.listings;
CREATE TRIGGER trg_listing_audit
  BEFORE UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.fn_listing_audit();

-- Auto-create user profile when auth user registers
CREATE OR REPLACE FUNCTION public.fn_handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, phone, name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.phone, NEW.email, NEW.id::TEXT),
    COALESCE(NEW.raw_user_meta_data->>'name', 'User'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'sale')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.fn_handle_new_user();

-- ============================================
-- REALTIME (Enable for key tables)
-- ============================================

ALTER PUBLICATION supabase_realtime ADD TABLE public.listings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.claims;
ALTER PUBLICATION supabase_realtime ADD TABLE public.locks;
