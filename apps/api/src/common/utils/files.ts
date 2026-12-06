export const BILL_IMAGE_PATTERN = /\.(png|jpe?g|webp)$/i;

export type BillImageMimeType = 'image/png' | 'image/jpeg' | 'image/webp';

export function mimeTypeFromFileName(fileName: string): BillImageMimeType {
  const extension = fileName.toLowerCase().split('.').pop();
  return extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : 'image/jpeg';
}
