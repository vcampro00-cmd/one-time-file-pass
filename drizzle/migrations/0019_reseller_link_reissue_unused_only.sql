CREATE OR REPLACE FUNCTION public.reissue_reseller_link(p_reseller uuid, p_short_code text, p_token text, p_new_short_code text, p_expires timestamptz)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE old public.reseller_links;
BEGIN
 SELECT * INTO old FROM public.reseller_links WHERE short_code = p_short_code AND reseller_id = p_reseller FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Link not found'; END IF;
 -- Once the profile is installed the certificate is settled: no further QR.
 IF old.used_at IS NOT NULL THEN RAISE EXCEPTION 'Link used'; END IF;
 IF old.replaced_by IS NOT NULL THEN RAISE EXCEPTION 'Link replaced'; END IF;
 INSERT INTO public.reseller_links(token, reseller_id, label, expires_at, short_code, model, device_udid, reissued)
  VALUES(p_token, p_reseller, old.label, p_expires, p_new_short_code, old.model, old.device_udid, true);
 UPDATE public.reseller_links SET replaced_by = p_new_short_code, expires_at = LEAST(expires_at, now()) WHERE token = old.token;
 RETURN p_new_short_code;
END; $function$;