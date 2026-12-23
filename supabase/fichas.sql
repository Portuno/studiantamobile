-- Las fichas de lo que se manda a Studianta. Ejecutar una vez en Supabase → SQL Editor, después de album.sql. Se puede repetir.
ALTER TABLE public.memories ADD COLUMN IF NOT EXISTS card TEXT;
ALTER TABLE public.memories ADD COLUMN IF NOT EXISTS ask TEXT;
NOTIFY pgrst, 'reload schema';
