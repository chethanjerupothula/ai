
CREATE TABLE public.device_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id TEXT UNIQUE NOT NULL,
  language TEXT NOT NULL DEFAULT 'telugu+english',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.device_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read their device preferences"
  ON public.device_preferences FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can insert device preferences"
  ON public.device_preferences FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can update device preferences"
  ON public.device_preferences FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);
