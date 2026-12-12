ALTER TABLE public.reseller_links ADD COLUMN model text;
ALTER TABLE public.reseller_links ADD CONSTRAINT reseller_links_model_check CHECK (model IN ('7','8','se2020','x','xs','xr','11'));
CREATE TABLE public.reseller_certificate_purchases (session_id text NOT NULL, environment text NOT NULL CHECK (environment IN ('sandbox','live')), reseller_id uuid REFERENCES public.resellers(id) ON DELETE SET NULL, link_token text NOT NULL REFERENCES public.reseller_links(token), model text NOT NULL CHECK (model IN ('7','8','se2020','x','xs','xr','11')), amount integer NOT NULL CHECK (amount > 0), created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (session_id, environment));
CREATE INDEX reseller_certificate_purchases_reseller_idx ON public.reseller_certificate_purchases(reseller_id, created_at DESC);
CREATE INDEX reseller_certificate_purchases_link_idx ON public.reseller_certificate_purchases(link_token);
GRANT ALL ON public.reseller_certificate_purchases TO service_role;
ALTER TABLE public.reseller_certificate_purchases ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.fulfill_reseller_certificate(p_session text, p_env text, p_reseller uuid, p_model text, p_amount integer, p_token text, p_short_code text, p_label text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE existing public.reseller_certificate_purchases; link public.reseller_links;
BEGIN
 IF p_env NOT IN ('sandbox','live') OR p_model NOT IN ('7','8','se2020','x','xs','xr','11') OR p_amount <> (CASE WHEN p_model = '7' THEN 5000 ELSE 10000 END) THEN RAISE EXCEPTION 'Invalid purchase'; END IF;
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
REVOKE ALL ON FUNCTION public.fulfill_reseller_certificate(text,text,uuid,text,integer,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.fulfill_reseller_certificate(text,text,uuid,text,integer,text,text,text) TO service_role;
CREATE FUNCTION public.certify_reseller_device(p_link text, p_udid text, p_product text, p_ios text, p_serial text, p_device_token text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE link public.reseller_links; result text; actual_model text;
BEGIN
 SELECT * INTO link FROM public.reseller_links WHERE token = p_link FOR UPDATE;
 IF NOT FOUND OR link.used_at IS NOT NULL OR link.expires_at <= now() THEN RAISE EXCEPTION 'Link unavailable'; END IF;
 actual_model := CASE WHEN p_product IN ('iPhone9,1','iPhone9,3') THEN '7' WHEN p_product IN ('iPhone10,1','iPhone10,4') THEN '8' WHEN p_product = 'iPhone12,8' THEN 'se2020' WHEN p_product IN ('iPhone10,3','iPhone10,6') THEN 'x' WHEN p_product = 'iPhone11,2' THEN 'xs' WHEN p_product = 'iPhone11,8' THEN 'xr' WHEN p_product = 'iPhone12,1' THEN '11' ELSE NULL END;
 IF link.model IS NOT NULL AND link.model IS DISTINCT FROM actual_model THEN RAISE EXCEPTION 'Model mismatch'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_udid,1));
 SELECT token INTO result FROM public.devices WHERE udid = p_udid LIMIT 1;
 IF result IS NULL THEN
  INSERT INTO public.devices(token,udid,product,ios_version,serial,reseller,reseller_id) VALUES(p_device_token,p_udid,p_product,p_ios,p_serial,true,link.reseller_id) RETURNING token INTO result;
 ELSE
  UPDATE public.devices SET reseller = true, reseller_id = link.reseller_id WHERE token = result;
 END IF;
 UPDATE public.reseller_links SET used_at = now() WHERE token = p_link;
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.certify_reseller_device(text,text,text,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.certify_reseller_device(text,text,text,text,text,text) TO service_role;
COMMENT ON COLUMN public.resellers.credits IS 'DEPRECATED for new purchases: retained for owner settlement of legacy balances.';