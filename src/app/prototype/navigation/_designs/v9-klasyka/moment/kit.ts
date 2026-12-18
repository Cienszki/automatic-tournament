// What a redesign of Start's moment card is (WP-77, `&moment=N`). A variant composes the whole first
// screen under the media, because some of them leave the right-hand card behind: it gets the parts
// Start already draws (the media, the title, the description, the links row) and places them with
// its own moment. Each draws `useMoment()` (model.ts), so they all say the same things.

import type React from 'react';

export interface HeroParts {
  media: React.ReactNode;
  title: React.ReactNode;
  description: React.ReactNode;
  links: React.ReactNode;
}

export interface MomentVariant {
  name: string;
  Hero: React.ComponentType<HeroParts>;
}

export const defineMoment = (variant: MomentVariant): MomentVariant => variant;
