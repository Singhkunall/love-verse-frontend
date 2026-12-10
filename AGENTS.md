# Project rules: Love-Verse FRONTEND repo

Stack: React 19 + Vite, Capacitor Android app (Java in android/), Agora RTC
Web SDK, PeerJS, Socket.IO client, Firebase notifications.
The BACKEND is a separate repository. You cannot see or edit it from here.

## Golden rule
Existing working features must NEVER break. Fixing one bug or adding one
feature must not change the behavior of anything else.

## How to work
1. Do exactly ONE task per request. Never mix a bug fix, a new feature and
   refactoring.
2. Change only the lines needed for the task. Do NOT refactor, rename,
   reformat, reorder imports, or "clean up" code I did not ask about.
3. Do not delete or rewrite working code, state, refs, hooks, handlers or
   event listeners unless the task explicitly requires it.
4. Before editing, tell me: (a) which files and functions you will change,
   (b) what else could be affected, (c) your plan. Wait for my OK if the
   change touches more than 2 files, or touches Android native code, auth,
   payments or anything that talks to the backend.
5. Never rewrite a whole file. Use small, targeted edits. Large files such as
   WatchTogether.jsx must only be edited in the specific function needed.
6. Read the code first. Search for every place a function, prop, event or key
   is used before changing it. Do not assume it is used once.
7. If something is unclear or risky, ask me. Do not guess.

## Contracts shared with the backend repo (do not change without my request)
- Socket.IO event names and payload shapes. The backend must match exactly.
  If a task needs a change here, STOP and tell me what the backend must
  change too, and in which order to deploy.
- REST API routes, request and response formats.
- Agora rules: channel name watch_voice_<roomId>; camera/voice uids < 1,000,000;
  Android screen-share uids >= 2,000,000.
- Window events and JavaScript bridges between web and Android
  (window.LoveVerseScreenShare, LoveVerseGoogleAuth, LoveVerseWidget,
  love_verse_* custom events).
- Android permissions, manifest entries, notification channel ids and
  Capacitor config.
- Environment variable names. Never hardcode keys or secrets. Never print or
  commit them.

## Protected features (must keep working after every change)
- Sign up, login, Google sign-in, logout, session persistence
- Partner connection, real-time chat
- Voice and video calls, answer/decline from notification
- Watch Together: YouTube sync, Direct MP4 sync, desktop screen share with
  audio, local video streaming, Android native screen share, watch voice chat
  (mic gate, push-to-talk, ducking), camera and partner PIP, in-movie chat,
  reactions, fullscreen and orientation lock
- Push notifications, home-screen widget, battery sync, permissions
- Ludo, orders, and every other screen already in the app
  (add each new feature to this list when it ships)

## Safety rules
- Never touch authentication, payments or user-data code without asking first.
- Never log tokens, passwords or personal data.
- Never disable security checks, validation or error handling to make
  something work.
- Do not add a dependency without asking me and explaining why.
- Do not upgrade existing dependencies unless I ask.

## Git
- One new branch per task (fix/<name> or feat/<name>). Never commit directly to
  main. Keep commits small with a clear message.

## After every change
1. Run: npm test -- --run && npm run build
   Also run npm run lint, and tell me if it shows NEW errors in files you
   touched (lint has old errors in other files, do not fix those).
2. If a check fails because of your change, fix it before telling me you are
   done.
3. Add or update a test for the bug or feature you touched when it is
   possible to test it.
4. Report:
   - What you changed (file + function)
   - What you did NOT change
   - Which protected features could be affected, and how you checked
   - What I should test manually on a real device
   - Anything you are unsure about
5. Do not claim something is fixed unless you verified it. Say
   "not verified" for anything you could not run.
