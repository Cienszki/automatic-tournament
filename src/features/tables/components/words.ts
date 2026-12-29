/** A difference with its sign: "+4", "−2", "0". Dates are in the schedule's words. */
export const signed = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
