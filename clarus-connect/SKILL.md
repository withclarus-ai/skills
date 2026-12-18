---
name: clarus-connect
description: Connects the AI agent in this repo to Clarus (withclarus.ai) so its production conversations are recorded, masked inside the app, for replaying and testing fixes later. Adds the Clarus tracer, marks background jobs, helps set up an optional read-only database login, and checks that real data arrives. Use when the user runs /clarus-connect, says "connect Clarus", "set up Clarus", or is onboarding to Clarus.
metadata:
  version: 0.1.1
---

# Connect this repo to Clarus

Clarus records what an AI agent does in production (the requests it answers, the SQL it runs with the rows it read,
the outside APIs and models it calls), masked inside the app before anything leaves it, so a conversation that went
wrong can be rebuilt and replayed later. Your job: get the Clarus tracer into the user's code and prove that real data
arrives. Work with the user, step by step.

Two different things share the word "setup": **this skill** (`/clarus-connect`, instructions for you) and the
**`clarus-setup` program** (shipped inside the tracer package, it edits dependency and build files and reports what's
left). You run the program; it never edits application code, you do, with the user's approval.

## Rules

- **Never print, paste, log or commit a key.** `CLARUS_API_KEY`, `SANITIZER_KEY` and `CLARUS_DATABASE_URL` live in
  `.env` and the user's deploy settings. Check a key exists with `grep -c '^CLARUS_API_KEY=' .env`; never `cat .env`,
  never echo a value, never ask the user to paste a key or a password into the chat.
- **Ask before you edit.** Show the exact files and lines you'll change (step 3) and wait for a yes.
- **Only touch what Clarus needs:** dependencies, the tracer's start lines (or `clarus-run` in a start command),
  `job(...)` wrappers, build files. Never change business logic, control flow, API responses, the runtime or the deploy
  target.
- **Never run the installer for the user.** It asks them to approve a code in their browser; they run it in their own
  terminal.
- **Use the package manager the project already uses.** Never hand-edit a lockfile.
- When something fails, say which step failed, what the tool said, and what to do. Don't skip a step silently.

## Progress checklist

Copy this into your reply and tick items off. If one doesn't apply, say why.

- [ ] 0. Keys present, `.env` ignored by git
- [ ] 1. Current package commands fetched
- [ ] 2. Agent services chosen; reference files read
- [ ] 3. Dry run read; plan shown; user said yes
- [ ] 4. Applied: dependency, start lines or `clarus-run`, jobs, conversation id
- [ ] 5. Read-only database login (optional, Postgres)
- [ ] 6. `clarus-setup check` ready; first spans arrived
- [ ] 7. Deploy steps told to the user; summary given

## 0. Check the keys

```sh
grep -cE '^(export )?(CLARUS_API_KEY|SANITIZER_KEY)=' .env    # expect 2
git check-ignore -q .env && echo ignored
```

If a key is missing or `.env` isn't ignored, stop and ask the user to run this in their own terminal, in this repo:

```sh
curl -fsSL https://app.withclarus.ai/install | sh
```

It makes sure git ignores `.env`, then finds the org's two keys and saves them in `.env`. Then continue.

**An org has one `CLARUS_API_KEY` and one `SANITIZER_KEY`, and every repo and service uses the same two.** The
installer never replaces them unless the user asks (`--replace-key`). How it finds them, in order:

- Already in this repo's `.env` or the environment (a teammate copied them from the team's secret store): it checks
  the API key with Clarus and uses both, with no sign-in.
- Saved on this laptop (`~/.clarus/credentials`, owner-only) when it set up another repo: no sign-in.
- Otherwise it signs in through the browser. For an org that has no key yet, it makes both. For an org that already
  has a key, it stops and says to get the two keys from the team's secret store or another repo's `.env`.

If it stopped like that, tell the user to copy both keys into this repo's `.env` themselves (never read, print or
copy a key for them), then run the installer again.

## 1. Fetch the current package commands

The tracer packages are served by Clarus, and their versions change, so never guess a version or file name. Fetch:

```sh
curl -fsSL https://app.withclarus.ai/install/packages.json
```

It returns (fields that matter here):

```json
{
  "skill":  { "name": "clarus-connect", "min_version": "0.1.0" },
  "ingest_url": "https://app.withclarus.ai/v1/spans",
  "python": { "version": "…", "url": "…", "sha256": "…", "setup": "uvx --from <url> clarus-setup", "setup_alternatives": ["pipx run --spec <url> clarus-setup"] },
  "node":   { "version": "…", "url": "…", "sha256": "…", "setup": "npx --yes --package <url> clarus-setup" },
  "setup_any": "…"
}
```

- Below, `<PY_SETUP>` means `python.setup`, `<NODE_SETUP>` means `node.setup`, `<ANY_SETUP>` means `setup_any`. Run
  them exactly as given. They run `clarus-setup` once without installing it into the project. If `uvx` isn't installed,
  use `setup_alternatives`.
- If this skill's `version` (top of this file) is lower than `skill.min_version`, tell the user to update the skill
  (see the README of github.com/withclarus-ai/skills) before going on.
- If `python` or `node` is `null`, that package isn't available right now: tell the user and stop for that language.
- If the user's Clarus site isn't `https://app.withclarus.ai` (they were given another address), fetch
  `packages.json` from that address instead; its commands then carry `CLARUS_URL=…`. The running tracer doesn't read
  `CLARUS_URL`: add `CLARUS_INGEST_URL=<ingest_url from packages.json>` to `.env` (and to the deploy settings), or the
  tracer sends to app.withclarus.ai, which refuses the key. Leave it unset for app.withclarus.ai.

## 2. Choose the services and read their references

Find the services: folders with a `pyproject.toml`, `requirements*.txt` or `package.json`. If there's more than one,
ask which ones run the AI agent and its tools; set up those. Clarus supports Python (3.9+) and Node/TypeScript.

Then load **only** the reference files that match, from `references/` next to this file:

| What you find | Read |
|---|---|
| Any Python service | `python.md` |
| Any Node / TypeScript service | `typescript.md` |
| `fastapi`, `starlette`, `uvicorn`, `gunicorn` | `fastapi.md` |
| `django` | `django.md` |
| `flask` | `flask.md` |
| `express`, `koa`, `fastify`, plain `http.createServer` | `express.md` |
| `next`, `@nestjs/*`, `hapi`, serverless or edge functions | `other-node.md` |
| celery, rq, dramatiq, arq, apscheduler, huey, bullmq, agenda, node-cron, a compose `worker`, cron scripts | `workers.md` |
| Chat sessions, conversation or thread ids | `conversations.md` |
| Postgres | `postgres-readonly.md` |
| Before telling the user how to deploy | `deploy.md` |
| Something doesn't work | `troubleshooting.md` |

## 3. Plan (the approval gate)

Run `clarus-setup` as a dry run in the repo root and read its JSON:

- Python services: `<PY_SETUP> --dry-run --json`
- Node / TypeScript services: `<NODE_SETUP> --dry-run --json`

From `services`, `changed_files` and `next_steps`, tell the user in a short list exactly what will change:

- the dependency it adds, and the build files it edits (Dockerfiles, CI);
- where the tracer starts: the `entry` step's best candidate, or `clarus-run` in front of which start command;
- which background jobs get wrapped (`job` steps) and which compose services need `clarus-run`;
- how conversations are identified (`conversation` step).

Ask: "Shall I make these changes?" Wait for a yes.

## 4. Apply

1. Run the same command with `--yes` instead of `--dry-run --json`.
2. **Start the tracer**, as the reference file for the language and framework says: either the start lines at the very
   top of the entry file, or `clarus-run` in front of the start command. Use `clarus-run` for multi-process servers
   (`uvicorn --workers N`, `gunicorn`, Node `cluster`).
3. **Background jobs** from the `job` steps: wrap each one (`workers.md`).
4. **Conversations**: if the `conversation` step says `none`, follow `conversations.md`.

## 5. The read-only database login (Postgres; optional, recommended)

With it, Clarus also keeps the rows each request touched (masked) and a masked snapshot (the first within about 10
minutes of connecting, then nightly), so a replay sees the data the agent saw. Skip this step if the agent has no Postgres. Follow `postgres-readonly.md`.

## 6. Verify

1. Run `<ANY_SETUP> check`. It must end ready. If not, fix what it names and run it again (`troubleshooting.md`).
2. Start the agent locally with `.env` loaded and send it one real request (or run its usual test conversation).
3. Ask the user to open their Setup page on app.withclarus.ai: **"First spans arrived"** ticks within about a minute.

## 7. Deploy and finish

Tell the user what `deploy.md` says, plainly. Finish with a short summary: the files changed, what's verified, and what
the user still has to do.
