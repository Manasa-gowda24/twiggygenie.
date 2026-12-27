import { neon } from '@neondatabase/serverless';

// Picks the link out of the setting, even if a name or quotes were pasted with it.
export const db = () => {
  const url = process.env.DATABASE_URL?.match(/postgres(ql)?:\/\/[^\s'\x22]+/)?.[0];
  if (!url) throw new Error('The DATABASE_URL setting has no postgresql:// link in it');
  return neon(url);
};
