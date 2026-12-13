ALTER TABLE public.reseller_links ADD COLUMN device_udid text, ADD COLUMN reissued boolean NOT NULL DEFAULT false, ADD COLUMN replaced_by text;

UPDATE public.reseller_links l SET device_udid = d.udid FROM public.devices d
WHERE l.used_at IS NOT NULL AND d.reseller_id = l.reseller_id AND d.created_at = l.used_at;

CREATE OR REPLACE FUNCTION public.certify_reseller_device(p_link text, p_udid text, p_product text, p_ios text, p_serial text, p_device_token text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE link public.reseller_links; result text; actual_model text;
BEGIN
 SELECT * INTO link FROM public.reseller_links WHERE token = p_link FOR UPDATE;
 IF NOT FOUND OR link.used_at IS NOT NULL OR link.expires_at <= now() THEN RAISE EXCEPTION 'Link unavailable'; END IF;
 IF link.device_udid IS NOT NULL AND link.device_udid IS DISTINCT FROM p_udid THEN RAISE EXCEPTION 'Device mismatch'; END IF;
 actual_model := CASE WHEN p_product IN ('iPhone9,1','iPhone9,3') THEN '7' WHEN p_product IN ('iPhone10,1','iPhone10,4') THEN '8' WHEN p_product = 'iPhone12,8' THEN 'se2020' WHEN p_product IN ('iPhone10,3','iPhone10,6') THEN 'x' WHEN p_product = 'iPhone11,2' THEN 'xs' WHEN p_product = 'iPhone11,8' THEN 'xr' WHEN p_product = 'iPhone12,1' THEN '11' ELSE NULL END;
 IF link.model IS NOT NULL AND link.model IS DISTINCT FROM actual_model THEN RAISE EXCEPTION 'Model mismatch'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_udid,1));
 SELECT token INTO result FROM public.devices WHERE udid = p_udid LIMIT 1;
 IF result IS NULL THEN
  INSERT INTO public.devices(token,udid,product,ios_version,serial,reseller,reseller_id) VALUES(p_device_token,p_udid,p_product,p_ios,p_serial,true,link.reseller_id) RETURNING token INTO result;
 ELSE
  UPDATE public.devices SET reseller = true, reseller_id = link.reseller_id WHERE token = result;
 END IF;
 UPDATE public.reseller_links SET used_at = now(), device_udid = p_udid WHERE token = p_link;
 RETURN result;
END; $function$;

-- One paid certificate keeps one valid link: an unused link is retired when reissued,
-- and a link reissued after certification only accepts the phone already registered.
CREATE FUNCTION public.reissue_reseller_link(p_reseller uuid, p_short_code text, p_token text, p_new_short_code text, p_expires timestamptz)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE old public.reseller_links;
BEGIN
 SELECT * INTO old FROM public.reseller_links WHERE short_code = p_short_code AND reseller_id = p_reseller FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Link not found'; END IF;
 IF old.replaced_by IS NOT NULL THEN RAISE EXCEPTION 'Link replaced'; END IF;
 IF old.used_at IS NOT NULL AND old.device_udid IS NULL THEN RAISE EXCEPTION 'No device'; END IF;
 INSERT INTO public.reseller_links(token, reseller_id, label, expires_at, short_code, model, device_udid, reissued)
  VALUES(p_token, p_reseller, old.label, p_expires, p_new_short_code, old.model, old.device_udid, true);
 UPDATE public.reseller_links SET replaced_by = p_new_short_code, expires_at = CASE WHEN used_at IS NULL THEN LEAST(expires_at, now()) ELSE expires_at END WHERE token = old.token;
 RETURN p_new_short_code;
END; $function$;

REVOKE ALL ON FUNCTION public.reissue_reseller_link(uuid, text, text, text, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reissue_reseller_link(uuid, text, text, text, timestamptz) TO service_role;