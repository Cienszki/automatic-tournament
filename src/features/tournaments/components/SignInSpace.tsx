// The place of the navbar's sign-in button until the visitor is known, so that the menu beside it
// does not move when the button comes. The same box as NavLogin's, with the same words, unseen.

import { LogIn } from 'lucide-react';

export const SignInSpace = ({ label }: { label: string }) => (
  <span aria-hidden className="invisible flex items-center self-stretch px-2">
    <span className="flex items-center gap-2 px-2 py-2 text-sm font-medium">
      <LogIn className="h-4 w-4" />
      <span className="hidden lg:inline">{label}</span>
    </span>
  </span>
);
