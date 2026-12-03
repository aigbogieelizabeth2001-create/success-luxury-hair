// Money is stored as kobo (integer). Convert to naira only for display.
export const formatNaira = (kobo: number) =>
  '₦' + Math.round(kobo / 100).toLocaleString('en-NG');

export const nairaToKobo = (naira: number) => Math.round(naira * 100);
