import sharp from 'sharp';
import { AppError } from '../common/errors/app-error';
import type { PromptImage } from '../llm/llm.service';

/** Longest edge of each zoomed crop (about the largest size the vision model uses without downscaling). */
const CROP_MAX_EDGE = 1568;
/** Never enlarge a crop more than this factor (beyond it upscaling adds blur, not detail). */
const MAX_UPSCALE = 2;

export interface PreparedBillImages {
  images: PromptImage[];
  width: number;
  height: number;
}

const SUPPORTED = new Set(['jpeg', 'png', 'webp', 'gif', 'tiff', 'heif', 'avif', 'bmp']);

/**
 * Prepares a bill image for the vision model:
 *  1. validates it decodes (clear error for corrupt / non-image uploads),
 *  2. applies EXIF rotation (phone photos),
 *  3. sends a full view plus two overlapping half-page crops (enlarged up to 2x for small photos) at
 *     higher effective resolution so small print (tables, history bars) stays legible.
 */
export async function prepareBillImages(imageBuffer: Buffer): Promise<PreparedBillImages> {
  let meta: sharp.Metadata;
  try {
    meta = await sharp(imageBuffer).metadata();
  } catch {
    throw new AppError('UNREADABLE_IMAGE', 'The file could not be read as an image. Upload a PNG or JPG of the bill.', 422);
  }
  if (!meta.format || !SUPPORTED.has(meta.format)) {
    throw new AppError('UNSUPPORTED_FILE', `Unsupported image format "${meta.format ?? 'unknown'}". Use PNG or JPG.`, 415);
  }
  const base = sharp(imageBuffer).rotate(); // honour EXIF orientation
  const { data: upright, info } = await base.toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  if (width < 300 || height < 300) {
    throw new AppError(
      'UNREADABLE_IMAGE',
      `The image is too small (${width}×${height}px) to read reliably. Use a scan or photo at least 800px wide.`,
      422,
    );
  }

  const toJpeg = (s: sharp.Sharp) => s.flatten({ background: '#ffffff' }).jpeg({ quality: 90 }).toBuffer();

  const images: PromptImage[] = [
    {
      data: await toJpeg(sharp(upright).resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })),
      mediaType: 'image/jpeg',
      label: 'Full bill:',
    },
  ];

  // Top/bottom half-page crops (10% overlap) give the model more pixels per character for small print.
  // Small phone photos are enlarged up to 2x so the crops are still worth sending.
  const halfHeight = Math.round(height * 0.55);
  const cropWidth = Math.min(CROP_MAX_EDGE, width * MAX_UPSCALE);
  const crops = [
    { top: 0, label: 'Zoomed crop — top half:' },
    { top: height - halfHeight, label: 'Zoomed crop — bottom half:' },
  ];
  for (const crop of crops) {
    images.push({
      data: await toJpeg(
        sharp(upright)
          .extract({ left: 0, top: crop.top, width, height: halfHeight })
          .resize({ width: cropWidth, height: CROP_MAX_EDGE, fit: 'inside' }),
      ),
      mediaType: 'image/jpeg',
      label: crop.label,
    });
  }
  return { images, width, height };
}
