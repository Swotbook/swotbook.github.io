/* Site settings.

   FEEDBACK_URL: where "Suggest a feature" goes in the copy inside Claude, or if accounts are turned off. On the website it's a
   form of its own, and messages arrive in Supabase (Table Editor > reports).
   VERSION goes with reports of mistakes and faults, to say which version they're about.

   Accounts (sign in and sync, with Supabase) are on while the two values below are filled in (empty them to
   turn accounts off). There's a "Sign in" button: students can create a free account with an email and password, or get a
   sign-in link by email, and their progress backs up and syncs between their devices. Without an account
   everything still saves on the device. How to set it up: supabase/SETUP.md.
   After changing anything here run: node tools/release.mjs <version> (README.md says why).
   Only ever paste the publishable key (sb_publishable_..., or the older anon key), NEVER a secret key
   (sb_secret_...) or the service_role key: this repo is public. */
export const VERSION = '52';   // written by tools/release.mjs
export const FEEDBACK_URL = 'https://github.com/Swotbook/swotbook.github.io/issues/new?title=Feature%20idea%3A%20';
export const SUPABASE_URL = 'https://ciorbxvzturzfpsbicya.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_PuW-o1og51rQ9-HvyhxKxw_Od09b8hB';
