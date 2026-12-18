# Troubleshooting

## `check --local` says ✗ recorded nothing

- Was the service started **with the tracer**? The start lines must be the first statements of the file that runs
  (`python.md`, `typescript.md`), or the start command must begin with `clarus-run`.
- Did it run **without** `CLARUS_API_KEY`? With a key and no `TAPE_DIR`, the tracer sends instead of writing files.
- Did the request reach this service, and not `/health` (never recorded)?
- A worker: did it run a job, and is the job wrapped in `job(...)` (`workers.md`)?
- Where did it write? `.tapes/` in the folder the process ran in. A process started from another folder writes there;
  `TAPE_DIR=<folder>` sets it.
- The tracer prints one line on stderr when it can't start, and the app keeps running untraced: look for it.

`<ANY_SETUP> check` (without `--local`) names a missing dependency (exit bit 4) or start lines (bit 8). Its key and
server bits (16, 32) are about keys on this machine: ignore them, keys live in production now.

## After the deploy, a service stays "waiting" on the Setup page

- Is `CLARUS_API_KEY` in the secret store that service reads, and did the service restart after it was added?
- The key was replaced (Setup page's Replace, or found in public): every copy of the old one stops working. The user
  puts the current one in the secret store. Never read or copy a key for them.
- A site other than app.withclarus.ai: is `CLARUS_INGEST_URL` set to that site's `ingest_url`?
- Does the service handle requests yet? "started, waiting for its first request" means the tracer runs and is fine.

## The database shows "can't connect" or "refused"

- **can't connect** (with a code): the host isn't reachable from production, the password is wrong (`28P01`), or the
  login doesn't exist yet. `clarus-setup db --apply` again makes a new password.
- **refused, the login can write**: `CLARUS_DATABASE_URL` holds the app's own login. It must be `clarus_ro`.
- **no database login**: `CLARUS_DATABASE_URL` isn't set in that service.

## Something the skill can't fix

Tell the user what failed and what the tool said, and point them to help@withclarus.ai.
