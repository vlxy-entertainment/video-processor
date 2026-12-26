import { Hono } from 'hono';
import { randomUUID } from 'node:crypto';
import { supabase } from '@/config/supabase';
import { logger } from '@/utils/logger';
import { QueueService } from '@/services/queueService';

const BUCKET_NAME = process.env.SUPABASE_STORAGE_BUCKET ?? 'videos';

const uploadRouter = new Hono();
const queueService = new QueueService();
let bucketChecked = false;

/**
 * Ensures the storage bucket exists. Safe to call repeatedly.
 */
async function ensureBucket(): Promise<void> {
  if (bucketChecked) {
    return;
  }

  const { error } = await supabase.storage.createBucket(BUCKET_NAME, { public: true });

  if (error && !/already exists/i.test(error.message)) {
    logger.warn(`Could not create Supabase Storage bucket '${BUCKET_NAME}': ${error.message}`);
  }

  bucketChecked = true;
}

/**
 * POST /upload
 *
 * Accepts multipart/form-data with one or more files under the `file` field.
 * Each file is uploaded to Supabase Storage and a queue entry is created with
 * `video_url` pointing at the uploaded object.
 */
uploadRouter.post(
  '/',
  async c => {
    try {
      await ensureBucket();

      const formData = await c.req.formData();
      const rawFiles = formData.getAll('file');
      const files = rawFiles.filter((f): f is File => f instanceof File);

      if (files.length === 0) {
        return c.json({ error: 'No files uploaded. Use the "file" form field.' }, 400);
      }

      const results = [];

      for (const file of files) {
        const originalName = file.name || 'video';
        const extension = originalName.includes('.')
          ? `.${originalName.split('.').pop()!.toLowerCase()}`
          : '.mp4';
        const objectPath = `${randomUUID()}${extension}`;

        logger.info(
          `Uploading file '${originalName}' (${file.size} bytes) to bucket '${BUCKET_NAME}'`
        );

        const buffer = Buffer.from(await file.arrayBuffer());

        const { error: uploadError } = await supabase.storage
          .from(BUCKET_NAME)
          .upload(objectPath, buffer, {
            contentType: file.type || 'video/mp4',
            upsert: false,
          });

        if (uploadError) {
          logger.error(`Failed to upload '${originalName}' to Supabase Storage:`, uploadError);
          throw new Error(`Upload failed for '${originalName}': ${uploadError.message}`);
        }

        const { data: publicUrlData } = supabase.storage
          .from(BUCKET_NAME)
          .getPublicUrl(objectPath);

        const videoUrl = publicUrlData.publicUrl;

        const queueItem = await queueService.addUploadedVideoToQueue(videoUrl, originalName);

        results.push({
          id: queueItem.id,
          name: originalName,
          size: file.size,
          videoUrl,
        });

        logger.info(`Uploaded '${originalName}' and queued as ${queueItem.id}`);
      }

      return c.json({ uploaded: results }, 201);
    } catch (error) {
      logger.error('Upload handler failed:', error);
      return c.json(
        { error: error instanceof Error ? error.message : 'Unknown upload error' },
        500
      );
    }
  }
);

export { uploadRouter };
