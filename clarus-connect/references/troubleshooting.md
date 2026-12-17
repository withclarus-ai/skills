# Troubleshooting

Start with `<ANY_SETUP> check`: it names the failing piece. Its exit code adds these together:

| code | means | do |
|---|---|---|
| 4 | a service lacks the tracer (not declared, or not importable) | re-run setup with `--yes`; install dependencies (`uv sync`, `npm install`) |
| 8 | the start lines are missing or not first, or nothing starts the tracer in a service or a compose service running its code | move the lines to the top, or add `clarus-run` to that start command |
| 16 | `CLARUS_API_KEY` or `SANITIZER_KEY` missing or invalid | the user runs the installer again (step 0) |
| 32 | the server rejected the key, or couldn't be reached | see "The key is rejected" below; or check the network |

## The key is rejected (401)

- **An org has one live API key.** Running the installer in a second repo, or making a key on the Setup page,
  replaces it, and the first repo's key stops working (the installer says so). Use the same `CLARUS_API_KEY` in every
  repo and service: the user copies it from the `.env` that has the newest one, themselves. Never read or copy it for
  them.
- **A site other than app.withclarus.ai**: is `CLARUS_INGEST_URL` set to that site's `ingest_url`? Without it the
  tracer sends to app.withclarus.ai, which doesn't know the key (SKILL.md, step 1).

## "First spans arrived" doesn't tick

- Is the app's process reading `.env`? Many dev servers don't load it on their own (`uvicorn --env-file .env`,
  `node --env-file=.env`, `dotenv`).
- Did the request go to the service that has the tracer, and not to `/health` (never recorded)?
- With several workers and the two lines only: switch to `clarus-run` (`fastapi.md`).
- Work done in a queue worker: is it wrapped in `job(...)`, and is the worker started with the tracer (`workers.md`)?
- The tracer prints one line on stderr when it can't start, and the app keeps running untraced: look for it in the
  app's log.

## Something the skill can't fix

Tell the user what failed and what the tool said, and point them to help@withclarus.ai.
