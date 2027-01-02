'use client';

// The choice of how to sign in, which `signIn()` opens (src/context/AuthContext.tsx): Discord, which
// leaves the page and comes back, or Google, in a window. Loaded when it opens.

import { DiscordMark, GoogleMark } from '@/components/auth/BrandMarks';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface Props { open: boolean; onOpenChange: (open: boolean) => void; discord: () => Promise<void>; google: () => Promise<void> }

export function SignInDialog({ open, onOpenChange, discord, google }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Zaloguj się</DialogTitle>
          <DialogDescription className="sr-only">Wybierz, jak chcesz się zalogować</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 pt-2">
          <button type="button" onClick={() => { onOpenChange(false); void discord(); }}
            className="flex items-center justify-center gap-3 rounded-md h-12 font-bold text-white transition-[filter] hover:brightness-110" style={{ background: '#5865F2' }}>
            <DiscordMark size={20} />Przez Discord
          </button>
          <button type="button" onClick={() => void google()}
            className="flex items-center justify-center gap-3 rounded-md h-12 font-bold border transition-colors hover:bg-black/5 dark:hover:bg-white/5">
            <GoogleMark size={20} />Przez Google
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
