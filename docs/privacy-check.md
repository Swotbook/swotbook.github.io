# Privacy check

*A short data protection impact assessment of the website, swotbook.github.io, last looked at on 29 December 2026. Look at it
again whenever Swotbook starts keeping something new. It's in plain words, and it isn't legal advice.*

## Who uses it

A level students, most of them 16 to 18, and some younger. So the whole site follows the rules meant for children, for
everyone, instead of asking people's ages. An account needs you to be 13 or over, the age in the UK at which you can agree to
an online service for yourself.

## What's kept, and why

| What | Where | Why | How long | Who can see it |
|---|---|---|---|---|
| Your revision: subjects, answers, cards, homework, dates, notes | On your own device | It's what the site is for | Until you clear it | Whoever uses the device |
| The same, if you make an account | A database in Frankfurt, Germany (Supabase) | So it's on all your devices, and safe if one is lost | Until you delete it or your account | You. Whoever runs the site could, and has no reason to |
| Your email address and a scrambled password, if you make an account | The same database | To sign in | Until you delete your account | Whoever runs the site can see the address, never the password |
| A report of a mistake, or a message | The same database | To fix it, or answer you | Until it's dealt with | Whoever runs the site. No name or address goes with it, unless you type one |
| A fault: which part of the site broke, and in what kind of browser | The same database, as a count | To fix it | 90 days | Whoever runs the site. It says nothing about who, or what they'd typed |
| How many devices opened the site today | The same database, as one number | To know if it's being used and is worth paying to keep up | For good | Whoever runs the site |

Nothing else is kept. There are no adverts, no tracking, no cookies, no location, no photos (they're read on your device and
thrown away), no public profiles, and no way for one student to find or message another. Nothing is sold or passed on.

The law wants an agreement with whoever holds the data for you. Supabase's is part of its terms, so there's nothing to sign:
its **Legal Documents** page, under the organisation, says so and has a copy.

GitHub, which hosts the site, and Supabase see the internet address of whoever connects, as every host does. Nobody else
does, except YouTube, and a YouTube video loads only if you add one yourself.

## What could go wrong, and what's been done about it

| Risk | What's been done | What's left |
|---|---|---|
| Someone sees another student's revision | Nobody can reach the tables. The site can only ask the database to save or load the progress of whoever is signed in. Tested by attacking a full copy in nearly 300 ways: none got in | Low |
| Someone guesses a student's password | Easy ones and ones from known leaks are turned away, too many tries are refused, and a new password signs every other device out | Low. Nobody can stop a person using the same password everywhere |
| Someone breaks into the accounts that run the site | There are no secret keys in the code, and the database's own rules can't be changed from the site | It needs two-step sign-in on GitHub and Supabase, and the database shut to direct connections. Whoever runs the site has to turn those on |
| Someone tries to break it, by filling it up or wearing it out | Limits on what one account can save and download. Tested on a copy: an attack that used to add 1,700 MB in half a minute now adds about 4 | Somebody determined could use up the free plan's allowance. Progress is on each device too, so revising carries on |
| Someone uses a shared or school computer after you | Signing out offers to clear it, and someone else signing in never gets your revision | Low, if people sign out |
| A student types something personal into a note or a message | Notes are private to them. The form asks for no names, and only takes what's typed | Low |
| Someone sends a friend a deck with something unkind in it | A deck goes in a link sent through their own messages. Nothing is public, nothing is added until you say so, and Swotbook never holds it | Low. The same as any message between friends |
| The site makes someone feel bad, or keeps them on it too long | No notifications, no leaderboards, no adverts. Streaks have rest days, daily goals are set by you, sessions end, and it never predicts a grade | Low |
| Data is lost | It's on the device and in the account, and can be saved as a file | The free database has no daily backups |

## Your rights, and how to use them

- **See it, or take it with you:** Settings > Backup > Save as a file.
- **Change it:** in the app.
- **Delete it:** Account > Delete your account. It goes there and then. Without an account, clear the site's data in your browser.
- **Say no to being counted, and to faults being sent:** the tick box on the privacy page. "Do not track" and Global Privacy Control are respected too.
- **Ask:** the form on the [privacy page](https://swotbook.github.io/privacy.html#contact). Whoever runs the site answers within a month.

## The Children's code

The ICO's 15 standards, and where Swotbook stands.

1. **Best interests of the child:** it's for revising, and earns nothing from anyone's time or data.
2. **Impact assessment:** this page.
3. **Right for the age:** everyone gets the most careful version.
4. **Openness:** a privacy page in plain words, and a line where it matters, such as above Create account.
5. **No harmful use of data:** see the table above.
6. **Keeps its own rules:** the privacy page is the promise, and this page is how it's checked.
7. **Private to begin with:** nothing you do leaves the device unless you make an account, send a message or share a link. The daily
   count says only "one more device", and a fault says only what broke.
8. **As little data as possible:** an email address, and what you save.
9. **Sharing:** none.
10. **Location:** never asked for.
11. **Parental controls:** none, and no hidden watching.
12. **Profiling:** it works out which topics you find hard, only to choose what you revise next. That stays with you.
13. **No nudging:** nothing pushes you to give more data. An account is offered, and "Not now" is remembered.
14. **Connected toys:** none.
15. **Tools to use your rights:** save, delete and ask, each a tap or two away.

## If there's ever a break-in

1. Change the passwords for GitHub, Supabase and the email address they use, and check two-step sign-in is on.
2. In Supabase, make new keys (**Project Settings**, then **API Keys**) and put the new publishable one in `js/config.js`.
3. If anyone's address or revision could have been seen, tell the ICO **within 72 hours** of finding out, on its website. The law
   asks for that unless nobody is likely to be harmed.
4. Tell the students it happened to, in plain words: what was seen, and what to do about it.
5. Write down what happened and what was changed, even if it turned out to be nothing.

## Still to decide

- How long to keep accounts that nobody uses. The law says not to keep things for longer than they're needed. Nothing will be
  two years old until December 2028, so there's time.
- Whether the data protection fee has to be paid: [the ICO's own questions](https://ico.org.uk/fee-self-assessment) say.
- Whether sharing a deck by link makes this a "user-to-user service" under the Online Safety Act:
  [Ofcom's checker](https://www.ofcom.org.uk/os-toolkit/regulation-checker/regulation-checker) says.
