/**
 * Supabase project for the Ranking page. Both values are meant to be public: what a player may
 * change is enforced by Row Level Security in supabase/schema.sql. Leave empty to turn Ranking off.
 */
/**
 * Local testing that sends nothing to the ranking or the cloud: `vite --mode offline`, or
 * VITE_OFFLINE=1 in .env.development.local (read by the dev server only, never by a deploy build).
 */
const OFFLINE = import.meta.env.MODE === 'offline' || import.meta.env.VITE_OFFLINE === '1';
export const SUPABASE_URL: string = OFFLINE ? '' : 'https://cpcpysmaubxujdvtwile.supabase.co';
export const SUPABASE_ANON_KEY: string = 'sb_publishable_IVfdgYAWxgjp5kOb1M0nXA_TxkBU7Fz';

/** Google login and cloud save. Off until Google Cloud and Supabase are set up (see supabase/v040.sql). */
export const GOOGLE_LOGIN: boolean = !OFFLINE;
