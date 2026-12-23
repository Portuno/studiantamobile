-- El álbum de Studianta: recuerdos (fotos, videos, enlaces) y cofres, con sus fotos en un cubo PRIVADO.
-- Ejecutar una vez en Supabase → SQL Editor. Se puede repetir sin romper nada. La app se da cuenta sola.
CREATE TABLE IF NOT EXISTS public.memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('foto', 'video', 'enlace')),
  note TEXT, url TEXT, title TEXT, site TEXT,
  ratio REAL, seconds REAL, photo_path TEXT, video_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.memory_boxes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '',
  color INT NOT NULL DEFAULT 0,
  items UUID[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_memories_user_date ON public.memories(user_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_memory_boxes_user ON public.memory_boxes(user_id);
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memory_boxes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "memories_own" ON public.memories;
CREATE POLICY "memories_own" ON public.memories FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "memory_boxes_own" ON public.memory_boxes;
CREATE POLICY "memory_boxes_own" ON public.memory_boxes FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('memories', 'memories', false, 47185920, ARRAY['image/jpeg', 'video/mp4'])
ON CONFLICT (id) DO NOTHING;
DROP POLICY IF EXISTS "memories_files_own" ON storage.objects;
CREATE POLICY "memories_files_own" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'memories' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'memories' AND (storage.foldername(name))[1] = auth.uid()::text);
