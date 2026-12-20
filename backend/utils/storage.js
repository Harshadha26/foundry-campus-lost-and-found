const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { config } = require('../config/env');
const { getSupabaseClient } = require('../config/supabase');
const { AppError } = require('./constants');
const { detectImageTypeFromBuffer } = require('./validators');

function ensureUploadsDir() {
  if (!fs.existsSync(config.uploadsDir)) {
    fs.mkdirSync(config.uploadsDir, { recursive: true });
  }
}

/**
 * Validates image bytes and uploads to Supabase Storage when configured,
 * falling back to local disk uploads/ during local development.
 */
async function uploadItemImage(file) {
  if (!file || !file.buffer) {
    throw new AppError('Item photograph is required.', 400);
  }

  const detected = detectImageTypeFromBuffer(file.buffer);
  if (!detected) {
    throw new AppError(
      'Invalid image file. Only valid JPG, JPEG, PNG, and WEBP images are allowed.',
      400
    );
  }

  const filename = `lost-${Date.now()}-${crypto.randomBytes(8).toString('hex')}${detected.ext}`;

  const supabase = getSupabaseClient();
  if (supabase) {
    const objectPath = `items/${filename}`;
    const { error } = await supabase.storage
      .from(config.supabaseStorageBucket)
      .upload(objectPath, file.buffer, {
        contentType: detected.mime,
        upsert: false,
      });

    if (error) {
      console.error('[Storage] Supabase upload failed:', error.message);
      throw new AppError('Failed to upload item image to storage. Please try again.', 502);
    }

    const { data: publicData } = supabase.storage
      .from(config.supabaseStorageBucket)
      .getPublicUrl(objectPath);

    return publicData.publicUrl;
  }

  // Local development fallback when Supabase Storage credentials are not yet set
  ensureUploadsDir();
  const targetPath = path.join(config.uploadsDir, filename);
  await fs.promises.writeFile(targetPath, file.buffer);
  return `/uploads/${filename}`;
}

/**
 * Best-effort cleanup of a previously uploaded image URL.
 */
async function deleteItemImage(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') return;

  try {
    if (imageUrl.startsWith('/uploads/')) {
      const safeName = path.basename(imageUrl);
      const localPath = path.join(config.uploadsDir, safeName);
      if (fs.existsSync(localPath)) {
        await fs.promises.unlink(localPath);
      }
      return;
    }

    const supabase = getSupabaseClient();
    if (supabase && imageUrl.includes(`/${config.supabaseStorageBucket}/`)) {
      const marker = `/storage/v1/object/public/${config.supabaseStorageBucket}/`;
      const idx = imageUrl.indexOf(marker);
      if (idx !== -1) {
        const objectPath = decodeURIComponent(imageUrl.slice(idx + marker.length));
        await supabase.storage.from(config.supabaseStorageBucket).remove([objectPath]);
      }
    }
  } catch (err) {
    console.warn('[Storage] Failed to clean up old image:', err.message);
  }
}

module.exports = {
  uploadItemImage,
  deleteItemImage,
};
