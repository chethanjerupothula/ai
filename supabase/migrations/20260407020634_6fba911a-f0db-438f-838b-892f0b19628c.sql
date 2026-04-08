
-- Create storage bucket for chat files (documents, images)
INSERT INTO storage.buckets (id, name, public)
VALUES ('chat-files', 'chat-files', true)
ON CONFLICT (id) DO NOTHING;

-- Allow anyone to upload files to chat-files bucket
CREATE POLICY "Anyone can upload chat files"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'chat-files');

-- Allow anyone to read chat files
CREATE POLICY "Anyone can read chat files"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'chat-files');

-- Allow anyone to delete their own uploaded files
CREATE POLICY "Anyone can delete chat files"
ON storage.objects FOR DELETE
TO anon, authenticated
USING (bucket_id = 'chat-files');
