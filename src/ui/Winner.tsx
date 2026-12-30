// "Zwycięzca": the one mark of whoever won, in the bracket, on the prizes and on the team's own page.

import { Trophy } from 'lucide-react';
import type { ReactNode } from 'react';
import './winner.css';

export const Winner = ({ children }: { children: ReactNode }) => (
  <span className="win font-logik-extended-bold"><Trophy aria-hidden strokeWidth={2.4} />{children}</span>
);
