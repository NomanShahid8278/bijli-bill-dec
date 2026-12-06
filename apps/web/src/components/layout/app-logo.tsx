import { Zap } from 'lucide-react';
import { navigate, routes } from '@/lib/router';

export function AppLogo() {
  return (
    <button onClick={() => navigate(routes.home())} className="group flex items-center gap-2.5 cursor-pointer">
      <span className="relative grid size-9 place-items-center rounded-xl bg-gradient-to-br from-yellow-300 to-orange-500 shadow-[0_0_30px_-4px_var(--glow)] transition-transform group-hover:rotate-6">
        <Zap className="size-5 text-zinc-900" fill="currentColor" />
      </span>
      <span className="text-left leading-tight">
        <span className="block font-semibold tracking-tight">Bijli Decoder</span>
        <span className="block text-[11px] text-muted-foreground">KE · LESCO · IESCO</span>
      </span>
    </button>
  );
}
