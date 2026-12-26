-- Add video_url column to video_processing_queue for directly uploaded files
-- When video_url is present, the processing pipeline downloads the video from this URL
-- instead of requesting a TorBox download URL.

ALTER TABLE video_processing_queue ADD COLUMN IF NOT EXISTS video_url TEXT;

COMMENT ON COLUMN video_processing_queue.video_url IS 'Direct URL to uploaded video (e.g. Supabase Storage public URL)';

CREATE INDEX IF NOT EXISTS idx_video_processing_queue_video_url ON video_processing_queue(video_url);
