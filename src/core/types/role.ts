/** Restaurant staff role — shared vocabulary between auth, navigation and features. */
export const ROLES = ['waiter', 'chef', 'manager'] as const;
export type Role = (typeof ROLES)[number];

export const isRole = (v: unknown): v is Role =>
  typeof v === 'string' && (ROLES as readonly string[]).includes(v);

/** Short role tag shown on role tiles (design: WT / CF / MG). Not translated. */
export const ROLE_TAGS: Readonly<Record<Role, string>> = {
  waiter: 'WT',
  chef: 'CF',
  manager: 'MG',
};
