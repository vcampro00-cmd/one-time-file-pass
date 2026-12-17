CREATE TABLE public.reseller_prices (
  reseller_id uuid NOT NULL REFERENCES public.resellers(id) ON DELETE CASCADE,
  model text NOT NULL CHECK (model IN ('7','8','se2020','x','xs','xr','11')),
  amount integer NOT NULL CHECK (amount BETWEEN 100 AND 100000),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (reseller_id, model)
);
COMMENT ON TABLE public.reseller_prices IS 'Owner-set certificate price in cents per reseller and model; a missing row means the default model price.';
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reseller_prices TO authenticated;
GRANT ALL ON public.reseller_prices TO service_role;
ALTER TABLE public.reseller_prices ENABLE ROW LEVEL SECURITY;
CREATE POLICY reseller_prices_operator_all ON public.reseller_prices FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.download_operators o WHERE o.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.download_operators o WHERE o.user_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.fulfill_reseller_certificate(p_session text, p_env text, p_reseller uuid, p_model text, p_amount integer, p_token text, p_short_code text, p_label text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE existing public.reseller_certificate_purchases; link public.reseller_links;
BEGIN
 -- p_amount is the amount verified against the paid Stripe line item; prices vary per reseller.
 IF p_env NOT IN ('sandbox','live') OR p_model NOT IN ('7','8','se2020','x','xs','xr','11') OR p_amount IS NULL OR p_amount NOT BETWEEN 100 AND 100000 THEN RAISE EXCEPTION 'Invalid purchase'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_env || ':' || p_session, 0));
 SELECT * INTO existing FROM public.reseller_certificate_purchases WHERE session_id = p_session AND environment = p_env;
 IF FOUND THEN
  IF existing.reseller_id IS DISTINCT FROM p_reseller OR existing.model <> p_model THEN RAISE EXCEPTION 'Incompatible purchase'; END IF;
  SELECT * INTO link FROM public.reseller_links WHERE token = existing.link_token;
 ELSE
  IF NOT EXISTS (SELECT 1 FROM public.resellers WHERE id = p_reseller AND active) THEN RAISE EXCEPTION 'Inactive reseller'; END IF;
  INSERT INTO public.reseller_links(token,reseller_id,label,expires_at,short_code,model) VALUES(p_token,p_reseller,left(p_label,80),now() + interval '24 hours',p_short_code,p_model) RETURNING * INTO link;
  INSERT INTO public.reseller_certificate_purchases(session_id,environment,reseller_id,link_token,model,amount) VALUES(p_session,p_env,p_reseller,p_token,p_model,p_amount);
 END IF;
 RETURN jsonb_build_object('token',link.token,'short_code',link.short_code,'model',link.model);
END; $$;