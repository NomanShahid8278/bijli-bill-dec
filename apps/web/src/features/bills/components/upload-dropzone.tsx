import { Loader2, Upload } from 'lucide-react';
import { useCallback } from 'react';
import { useDropzone, type FileRejection } from 'react-dropzone';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAnalyzeBill } from '../hooks/use-bills';

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = { 'image/png': ['.png'], 'image/jpeg': ['.jpg', '.jpeg'], 'image/webp': ['.webp'] };

export function UploadDropzone() {
  const analyzeBill = useAnalyzeBill();
  const onDrop = useCallback(
    (acceptedFiles: File[], rejectedFiles: FileRejection[]) => {
      if (rejectedFiles.length) {
        toast.error('That file type is not supported', { description: 'Upload a PNG, JPG or WEBP image of the bill.' });
        return;
      }
      if (acceptedFiles[0]) analyzeBill.mutate(acceptedFiles[0]);
    },
    [analyzeBill],
  );
  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, multiple: false, maxSize: MAX_UPLOAD_BYTES, accept: ACCEPTED_IMAGE_TYPES });
  const isUploading = analyzeBill.isPending;

  return (
    <div
      {...getRootProps()}
      className={cn(
        'group relative cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed p-8 text-center transition-all sm:p-12',
        isDragActive ? 'border-primary bg-primary/10 scale-[1.01]' : 'border-border hover:border-primary/60 hover:bg-muted/40',
      )}
    >
      <input {...getInputProps()} aria-label="Upload bill image" />
      <div className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 transition-opacity group-hover:opacity-100 [background:radial-gradient(400px_circle_at_50%_0%,var(--glow),transparent_70%)]" />
      <div className="relative mx-auto grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-yellow-300/90 to-orange-500/90 text-zinc-900 shadow-[0_10px_40px_-10px_var(--glow)] animate-float">
        {isUploading ? <Loader2 className="size-7 animate-spin" /> : <Upload className="size-7" />}
      </div>
      <h3 className="relative mt-5 text-lg font-semibold">{isDragActive ? 'Drop it like it’s hot ⚡' : 'Drop your electricity bill here'}</h3>
      <p className="relative mt-1 text-sm text-muted-foreground">Scan, screenshot or phone photo · PNG / JPG up to 15 MB</p>
      <Button className="relative mt-5" disabled={isUploading}>
        {isUploading ? 'Uploading…' : 'Choose image'}
      </Button>
    </div>
  );
}
