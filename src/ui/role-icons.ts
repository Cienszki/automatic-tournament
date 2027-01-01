// The icon of each of Dota's five positions, the same on every page.

import { Eye, HandHelping, Shield, Sparkles, Swords, type LucideIcon } from 'lucide-react';

const ICONS: Readonly<Record<string, LucideIcon>> = { carry: Swords, mid: Sparkles, offlane: Shield, soft_support: HandHelping, hard_support: Eye };

/** By the database's name ("soft_support") or the statistics' ("Soft Support"). */
export const roleIcon = (role: string | null | undefined): LucideIcon | null => (role ? ICONS[role.toLowerCase().replace(' ', '_')] ?? null : null);
