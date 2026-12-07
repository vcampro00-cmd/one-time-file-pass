ALTER TABLE public.access_codes DROP CONSTRAINT access_codes_model_check;
ALTER TABLE public.access_codes ADD CONSTRAINT access_codes_model_check CHECK (model = ANY (ARRAY['7'::text, '8'::text, 'se2020'::text, '11'::text]));

ALTER TABLE public.devices DROP CONSTRAINT devices_installer_model_check;
ALTER TABLE public.devices ADD CONSTRAINT devices_installer_model_check CHECK (installer_model = ANY (ARRAY['7'::text, '8'::text, 'se2020'::text, '11'::text]));