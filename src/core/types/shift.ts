/** Work shift of a staff member — shared by the session (signed-in user) and staff management. */
export const SHIFTS = ['morning', 'afternoon', 'evening', 'fullTime'] as const;
export type Shift = (typeof SHIFTS)[number];

/**
 * Working hours per shift. The API only knows the shift, so the label is the restaurant's
 * schedule (design: "14:00–22:00").
 */
export const SHIFT_HOURS: Readonly<Record<Shift, string>> = {
  morning: '06:00–14:00',
  afternoon: '14:00–22:00',
  evening: '17:00–23:00',
  fullTime: '08:00–22:00',
};
