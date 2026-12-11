-- ============================================================================
-- Yo China - Supabase Row Level Security (RLS) & RBAC Hardening Script
-- Safe, non-destructive (no DROP TABLE / TRUNCATE). Review before running in
-- Supabase SQL Editor.
-- ============================================================================

-- 1. Role helper functions (SECURITY DEFINER, locked search_path)
CREATE OR REPLACE FUNCTION public.current_staff_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.staff
  WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    AND active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.has_staff_role(allowed_roles text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(public.current_staff_role() = ANY(allowed_roles), false);
$$;

REVOKE ALL ON FUNCTION public.current_staff_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_staff_role() TO authenticated;
REVOKE ALL ON FUNCTION public.has_staff_role(text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_staff_role(text[]) TO authenticated;

-- 2. STAFF table: only active staff can read their own row; only owner can manage all staff
ALTER TABLE IF EXISTS public.staff ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS staff_self_read ON public.staff;
CREATE POLICY staff_self_read ON public.staff
  FOR SELECT TO authenticated
  USING (
    lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    OR public.has_staff_role(ARRAY['owner'])
  );

DROP POLICY IF EXISTS staff_owner_write ON public.staff;
CREATE POLICY staff_owner_write ON public.staff
  FOR ALL TO authenticated
  USING (public.has_staff_role(ARRAY['owner']))
  WITH CHECK (public.has_staff_role(ARRAY['owner']));

-- 3. MENU table: public read of menu; only admin/owner can modify
ALTER TABLE IF EXISTS public.menu ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS menu_public_read ON public.menu;
CREATE POLICY menu_public_read ON public.menu
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS menu_admin_write ON public.menu;
CREATE POLICY menu_admin_write ON public.menu
  FOR ALL TO authenticated
  USING (public.has_staff_role(ARRAY['admin', 'owner']))
  WITH CHECK (public.has_staff_role(ARRAY['admin', 'owner']));

-- 4. SETTINGS table: public read of safe keys only via RPC or restricted select; admin/owner write
ALTER TABLE IF EXISTS public.settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS settings_staff_read ON public.settings;
CREATE POLICY settings_staff_read ON public.settings
  FOR SELECT TO authenticated
  USING (public.has_staff_role(ARRAY['kitchen', 'admin', 'owner']));

DROP POLICY IF EXISTS settings_admin_write ON public.settings;
CREATE POLICY settings_admin_write ON public.settings
  FOR ALL TO authenticated
  USING (public.has_staff_role(ARRAY['admin', 'owner']))
  WITH CHECK (public.has_staff_role(ARRAY['admin', 'owner']));

-- 5. ORDERS table: public cannot SELECT raw customer PII; only kitchen/admin/owner can read/update
-- (Customers place orders via place_order RPC and track via track_order RPC)
ALTER TABLE IF EXISTS public.orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS orders_staff_read ON public.orders;
CREATE POLICY orders_staff_read ON public.orders
  FOR SELECT TO authenticated
  USING (public.has_staff_role(ARRAY['kitchen', 'admin', 'owner']));

DROP POLICY IF EXISTS orders_staff_update ON public.orders;
CREATE POLICY orders_staff_update ON public.orders
  FOR UPDATE TO authenticated
  USING (public.has_staff_role(ARRAY['kitchen', 'admin', 'owner']))
  WITH CHECK (public.has_staff_role(ARRAY['kitchen', 'admin', 'owner']));

DROP POLICY IF EXISTS orders_owner_delete ON public.orders;
CREATE POLICY orders_owner_delete ON public.orders
  FOR DELETE TO authenticated
  USING (public.has_staff_role(ARRAY['owner']));

-- 6. WAITER_CALLS table: anon/customer can insert bounded table_number; staff read/resolve
ALTER TABLE IF EXISTS public.waiter_calls ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS waiter_calls_insert ON public.waiter_calls;
CREATE POLICY waiter_calls_insert ON public.waiter_calls
  FOR INSERT TO anon, authenticated
  WITH CHECK (table_number BETWEEN 1 AND 500 AND coalesce(resolved, false) = false);

DROP POLICY IF EXISTS waiter_calls_staff_rw ON public.waiter_calls;
CREATE POLICY waiter_calls_staff_rw ON public.waiter_calls
  FOR ALL TO authenticated
  USING (public.has_staff_role(ARRAY['kitchen', 'admin', 'owner']))
  WITH CHECK (public.has_staff_role(ARRAY['kitchen', 'admin', 'owner']));

-- 7. PURCHASES / VENDOR_PAYMENTS / KHARCHA / VENDORS: admin & owner only
ALTER TABLE IF EXISTS public.purchases ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS purchases_admin_all ON public.purchases;
CREATE POLICY purchases_admin_all ON public.purchases
  FOR ALL TO authenticated
  USING (public.has_staff_role(ARRAY['admin', 'owner']))
  WITH CHECK (public.has_staff_role(ARRAY['admin', 'owner']));

ALTER TABLE IF EXISTS public.vendor_payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS vendor_payments_admin_all ON public.vendor_payments;
CREATE POLICY vendor_payments_admin_all ON public.vendor_payments
  FOR ALL TO authenticated
  USING (public.has_staff_role(ARRAY['admin', 'owner']))
  WITH CHECK (public.has_staff_role(ARRAY['admin', 'owner']));

ALTER TABLE IF EXISTS public.kharcha ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS kharcha_admin_all ON public.kharcha;
CREATE POLICY kharcha_admin_all ON public.kharcha
  FOR ALL TO authenticated
  USING (public.has_staff_role(ARRAY['admin', 'owner']))
  WITH CHECK (public.has_staff_role(ARRAY['admin', 'owner']));

ALTER TABLE IF EXISTS public.vendors ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS vendors_admin_all ON public.vendors;
CREATE POLICY vendors_admin_all ON public.vendors
  FOR ALL TO authenticated
  USING (public.has_staff_role(ARRAY['admin', 'owner']))
  WITH CHECK (public.has_staff_role(ARRAY['admin', 'owner']));

-- 8. STORAGE POLICIES (bills bucket = private admin/owner only; menu bucket = public read, admin/owner write)
DROP POLICY IF EXISTS bills_admin_rw ON storage.objects;
CREATE POLICY bills_admin_rw ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'bills' AND public.has_staff_role(ARRAY['admin', 'owner']))
  WITH CHECK (bucket_id = 'bills' AND public.has_staff_role(ARRAY['admin', 'owner']));

DROP POLICY IF EXISTS menu_public_read_obj ON storage.objects;
CREATE POLICY menu_public_read_obj ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'menu');

DROP POLICY IF EXISTS menu_admin_write_obj ON storage.objects;
CREATE POLICY menu_admin_write_obj ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'menu' AND public.has_staff_role(ARRAY['admin', 'owner']))
  WITH CHECK (bucket_id = 'menu' AND public.has_staff_role(ARRAY['admin', 'owner']));
