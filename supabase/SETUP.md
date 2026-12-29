# Turning on accounts: sign in and sync between devices

The sign-in screens are already built into the site. They stay hidden until the site is connected to
Supabase, a free online database. Connecting takes about 10 minutes and you only do it once. Afterwards a
**Sign in** button appears, and you can create an account to back up your progress and use it on your
phone and laptop.

It's easiest on a laptop or computer, but a phone works too. Supabase sometimes renames buttons, so a
label may be slightly different from what's written here.

## 1. Create a Supabase project

1. Go to **supabase.com** and click **Start your project**.
2. Sign in with **GitHub** (the same account as this repo is easiest).
3. Click **New project**. If it asks for an organisation, accept the one it suggests (Free plan).
4. Fill in:
   - **Project name**: `swotbook`
   - **Database password**: click **Generate a password**. The site never needs it, but save it in your password manager anyway.
   - **Region**: **West EU (London)**, the closest to the UK.
5. Click **Create new project** and wait a minute or two until it stops saying it's setting up.

## 2. Create the table

**If the site is already connected** (step 4), open **https://swotbook.github.io/supabase/**, on a laptop if you can. It has
a button to copy everything, a button that opens the right page in Supabase, and a button that checks it worked.

By hand:

1. In the left sidebar, click **SQL Editor** (the icon looks like `>_`).
2. Click **New query** (or the **+** button).
3. Open [`schema.sql`](schema.sql) in this folder, copy **all** of it, and paste it into the editor.
4. Click **Run** (on the right under the editor, or Ctrl/Cmd + Enter).
5. You should see **Success. No rows returned**.

If it stops and says **Potential issue detected**, with something about destructive operations, that's expected: it
replaces its own rules with the newer ones. Click **Run query**. Nothing saved is touched. There's no need to save the
query itself.

This creates four tables, and nobody can touch any of them from outside. The site can only call a few functions, and each
one checks who's asking and what it's been given first:

- `items`: people's progress. `save` and `load` only ever work on your own. There are limits on how much one account can
  keep, save in a day and download in a day, far more than years of revision needs, so nobody can sign up and fill your
  database. If it gets nearly full, new accounts have to wait and everyone else carries on.
- `reports`: mistakes and messages people send from the site. Anyone can send one, and only you can read them, here.
- `visits`: how many devices opened the site each day. One number a day, and nothing about who.
- `faults`: what has broken on people's devices, and how many times. It says which part of the site and what kind of
  browser, and nothing about who.

It also lets people delete their own account. To check: click **Table Editor** in the sidebar and look at each
table. There should be no "RLS disabled" warning. Supabase's **Security Advisor** may list the functions, saying anyone can
call them. That's on purpose: they're how the site works.

**Set this up before 30 December 2026?** It needs doing once more, with the newer `schema.sql`:
https://swotbook.github.io/supabase/ has the buttons. Until then, deleting an account, reporting a mistake and the
count don't work, and the newer limits aren't there. Everything saved stays as it is, and it's safe to run more than once.

## 3. Let the site sign people in

1. In the left sidebar, click **Authentication**, then **URL Configuration**.
2. Set **Site URL** to `https://swotbook.github.io/` and click **Save**.
3. Under **Redirect URLs**, click **Add URL**, paste the same address, and save.
4. Go to **Authentication**, then **Sign In / Providers**, then **Email**. Check **Enable Email provider** is on.
5. On the same page, **turn off Confirm email** and click **Save**.

Why step 5: until you connect your own email service, Supabase only sends emails to the addresses on your
Supabase team (the email of the account you signed up to Supabase with). Any other address gets
"Email address not authorized". With **Confirm email** off, anyone can create an account with an email and
password straight away, with no email needed.

The **Forgot your password? Get a sign-in link** option still sends an email, so for now it only works for
your Supabase team email, a few times an hour. To send to anyone, add an email service (Resend, Brevo and
others have free plans) under **Authentication**, then **Emails**, then **SMTP Settings**. Then you can
turn **Confirm email** back on if you like. Turn on **Require current password when updating** as well (**Sign In /
Providers**, then **Email**), so that somebody who finds a laptop signed in can't change its owner's password. Not before:
without emails, being signed in is the only way back in for someone who has forgotten theirs.

## 4. Copy two values into the site

1. Click the **Connect** button at the top of your project. It shows the **Project URL** and the
   **Publishable key**. (They're also under **Project Settings**, then **API Keys**.)
2. The Project URL looks like `https://abcdefghijkl.supabase.co`.
3. The publishable key starts `sb_publishable_`. If you only see a long key starting `eyJ` labelled
   **anon**, that's the older version and works too, but Supabase is retiring those in early 2027.
   - **Never** copy a **Secret** key (`sb_secret_...`) or the **service_role** key. They skip all the
     security, and this repo is public.
4. Open `js/config.js` in this repo and paste them between the quotes:

   ```js
   export const SUPABASE_URL = 'https://abcdefghijkl.supabase.co';
   export const SUPABASE_ANON_KEY = 'sb_publishable_...';
   ```

5. Open `index.html`. Near the top, a line starting `<meta http-equiv="Content-Security-Policy"` lists every
   address the page is allowed to talk to. Change the `supabase.co` address in it to your Project URL.
6. Commit the change, or send both values to Claude and ask it to do it.

The publishable key is designed to be public. On its own it can't read anything: the database only answers somebody
who's signed in, and only with their own progress.

## 5. Sign in on each device

1. Open the site and tap **Sign in** (top of the intro page, or in the sidebar; on a phone it's the
   person icon at the top). If you don't see it yet, close the site and open it again so it picks up the update.
2. Tap **Create a free account**, enter your email and a password (at least 8 characters), and tap
   **Create account**.
3. The account screen shows **Synced**. Everything already on that device is added to your account.
4. On your other device, open the site, tap **Sign in** and use the same email and password. Your subjects
   and progress download.

Change your password any time from the account screen (tap **Account** in the sidebar). On a shared computer,
sign out when you've finished: it offers to clear your revision off that computer too.

## 6. Get ready for a whole class

Supabase allows about 30 new accounts every 5 minutes from one internet address, and a whole school usually shares
one. Go to **Authentication**, then **Rate Limits** (https://swotbook.github.io/supabase/ has a button for it), and change
two of the numbers:

- the one that starts **Rate limit for sign-ups (email/phone)**, from 30 to **100**. That's 30 people at the same moment, then
  20 a minute. Don't make it much bigger: it's also what stops somebody making thousands of fake accounts.
- the one that starts **Rate limit for sign-ins (PKCE flow, passwords**, from 150 to **300**. Every device that's signed in
  counts towards this one about once an hour.

Then click **Save changes**. The site copes if a limit is reached, and nothing is lost.

## 7. Look in now and then

- **Table Editor > reports**, every week or so: mistakes to fix, and messages. The privacy page promises anyone who
  asks about their data an answer within a month. Tick `done` when you've dealt with one.
- **Table Editor > faults**: if something keeps breaking, it's in here. Send it to Claude, or whoever looks after the code.
- **Table Editor > visits**: how many devices opened the site each day.
- **Usage**, on your organisation's page: how much of the free plan is used. Supabase emails you if a limit is passed.
  [The README](../README.md#how-many-students-it-can-take) says roughly how many students that is.

## 8. Keep the keys to it safe

The site can only be as safe as the two accounts that run it.

- Turn on **two-step sign-in** for GitHub (**Settings**, then **Password and authentication**). Whoever has your GitHub
  account can change the site.
- Do the same for Supabase (https://supabase.com/dashboard/account/security, **Set up multi-factor authentication**) if you
  sign in there with an email and password. If you sign in with GitHub, the first one covers it.
- Shut the way in that's meant for programmers. Under **Database**, then **Settings**, find **Network restrictions**, press
  **Restrict all access** and then **Confirm**. After that nobody can connect straight to the database, even with its password.
  The site and the SQL editor don't use that way in, so they carry on.
- If you ever move to Pro, leave the **Spend Cap** on, so that nobody can run up a bill for you.
- Never send anyone the **database password**, a **Secret** key (`sb_secret_...`) or the **service_role** key, whoever
  they say they are. Nothing on the site needs them. If one ever gets out, make a new one straight away under
  **Project Settings**.

## If somebody messes about

The limits stop anyone filling the database or slowing it down for long, and nobody can reach another person's progress. If
you still see hundreds of accounts you don't believe in:

1. Go to **Authentication**, then **Sign In / Providers**, and turn off **Allow new users to sign up**. Everyone who already
   has an account carries on as normal, and the site still works without one.
2. In the SQL Editor, this lists the accounts made in the last day and how much each has saved:

   ```sql
   select u.email, u.created_at, coalesce(a.held, 0) / 1000 as kb
     from auth.users u left join private.accounts a on a.id = u.id
    where u.created_at > now() - interval '1 day' order by u.created_at;
   ```

3. Delete the fake ones under **Authentication**, then **Users**. What they'd saved goes with them. Then turn sign-ups back on.

## If something goes wrong

- **"Email address not authorized"**: **Confirm email** is still on (step 3.5), or you asked for a sign-in
  link to an address that isn't on your Supabase team.
- **Signing in does nothing, or says it couldn't sync**: check the table was created (step 2) and that
  both values in `js/config.js` were pasted in full, inside the quotes.
- **Too many tries**: Supabase limits sign-ins and emails per hour. Wait a few minutes.
- **Supabase may pause a free project that nobody has used for about a week.** Open your project on
  supabase.com and restore it. Nothing is lost, and progress is always saved on each device too.
