// Whether teams can sign up, by what the organizer stored. The clock is left to the browser: a page
// is kept between visits, so only it knows that the end has passed. Pure.

export interface Registration { enabled: boolean; maxTeams?: number; closesAt?: string }

export const signUpsOpen = (status: string, { enabled }: Registration): boolean => enabled && status === 'registration';
