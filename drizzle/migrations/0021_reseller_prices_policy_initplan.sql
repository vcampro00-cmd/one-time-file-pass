DROP POLICY reseller_prices_operator_all ON public.reseller_prices;
CREATE POLICY reseller_prices_operator_all ON public.reseller_prices FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.download_operators o WHERE o.user_id = (select auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.download_operators o WHERE o.user_id = (select auth.uid())));