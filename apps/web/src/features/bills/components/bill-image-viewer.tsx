import { Maximize2, Minus, Plus, RotateCw } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;

interface BillImageViewerProps {
  src: string;
  alt: string;
  /** Shows the animated scan line while the bill is being analysed. */
  isScanning?: boolean;
}

export function BillImageViewer({ src, alt, isScanning }: BillImageViewerProps) {
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [rotation, setRotation] = useState(0);
  return (
    <div className="glass relative overflow-hidden rounded-xl">
      <div className="flex items-center gap-1 border-b px-3 py-2 text-xs text-muted-foreground">
        <span className="mr-auto font-medium">Bill image</span>
        <Button variant="ghost" size="icon" className="size-7" aria-label="Zoom out" onClick={() => setZoom((value) => Math.max(MIN_ZOOM, value - ZOOM_STEP))}>
          <Minus />
        </Button>
        <span className="w-10 text-center tabular-nums">{Math.round(zoom * 100)}%</span>
        <Button variant="ghost" size="icon" className="size-7" aria-label="Zoom in" onClick={() => setZoom((value) => Math.min(MAX_ZOOM, value + ZOOM_STEP))}>
          <Plus />
        </Button>
        <Button variant="ghost" size="icon" className="size-7" aria-label="Rotate" onClick={() => setRotation((value) => (value + 90) % 360)}>
          <RotateCw />
        </Button>
        <a href={src} target="_blank" rel="noreferrer">
          <Button variant="ghost" size="icon" className="size-7" aria-label="Open full size">
            <Maximize2 />
          </Button>
        </a>
      </div>
      <div className="relative max-h-[78vh] overflow-auto scrollbar-thin bg-muted/30">
        <img
          src={src}
          alt={alt}
          style={{ width: `${zoom * 100}%`, transform: `rotate(${rotation}deg)` }}
          className={cn('mx-auto block max-w-none origin-center transition-[width,transform] duration-300', isScanning && 'opacity-80')}
        />
        {isScanning && (
          <>
            <div className="pointer-events-none absolute inset-0 bg-primary/5" />
            <div className="pointer-events-none absolute inset-x-0 h-[3px] animate-scan bg-gradient-to-r from-transparent via-primary to-transparent shadow-[0_0_24px_6px_var(--glow)]" />
          </>
        )}
      </div>
    </div>
  );
}
