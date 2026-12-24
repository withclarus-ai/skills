---
name: clarus-connect
description: Connects the AI agent in this repo (and the app's other repos) to Clarus (withclarus.ai) so its production conversations are recorded, masked inside the app, for replaying and testing fixes later. Adds the Clarus tracer, marks background jobs, checks it records on this machine, sets up the read-only database login with the user, and opens a pull request. Use when the user runs /clarus-connect, says "connect Clarus", "set up Clarus", or is onboarding to Clarus.
metadata:
  version: 0.2.6
---

# Connect this repo to Clarus

Clarus records what an AI agent does in production (the requests it answers, the SQL it runs with the rows it read,
the outside APIs and models it calls), masked inside the app before it is sent, so a conversation that went wrong can be
rebuilt and replayed later. Masking can miss some values. Your job: put the Clarus tracer into the code, prove it records on this
machine, get the read-only database login made, and open a pull request. The user merges and deploys it.

Two different things share the word "setup": **this skill** (`/clarus-connect`, instructions for you) and the
**`clarus-setup` program** (inside the tracer package; it edits dependency and build files, checks, and makes the
database login). You run the program; it never edits application code, you do.

## Rules

- **Never print, paste, log or commit a key or a password**, and never ask the user to paste one into this chat.
  `CLARUS_API_KEY`, `SANITIZER_KEY` and `CLARUS_DATABASE_URL` belong in production's secret store, which the user fills
  themselves. Never read `.env` files. Never put a key on this laptop: the local check needs no Clarus key.
- **Commands that show or ask for a secret run in the user's own terminal**, never through you and never with Claude
  Code's `!` prefix (its output lands in this chat): `clarus-setup db --apply`, and any command that sets a secret in
  their platform. Give the command, then wait for the user to say it's done.
- **Don't ask before editing.** The pull request is the review. Only touch what Clarus needs: dependencies, the tracer's
  start lines (or `clarus-run` in a start command), `job(...)` wrappers, the conversation id, build files. Never change
  business logic, control flow, API responses, the runtime or the deploy target.
- **Use the package manager the project already uses.** Never hand-edit a lockfile.
- **Say little.** One short line per thing done: `imported`, `added the tracer to api (app/main.py)`, `wrapped 2 jobs
  in worker`, `local check: ✓ api · ✓ worker`, `opening PR`. No checklists, no progress bars, no long explanations
  unless something fails. When something fails, say which step, what the tool said, and what to do.

## 0. Fetch the current package commands

The tracer packages are served by Clarus and their versions change, so never guess a version or file name:

```sh
curl -fsSL https://app.withclarus.ai/install/packages.json
```

Fields used below: `<PY_SETUP>` is `python.setup`, `<NODE_SETUP>` is `node.setup`, `<ANY_SETUP>` is `setup_any`,
`<DB_APPLY>` is `db_apply`. Run them exactly as given; if `uvx` is missing, use `python.setup_alternatives`.

`setup_any` and `db_apply` run through `npx`. Without `npx` (no Node), `<ANY_SETUP>` is `python.setup` and `<DB_APPLY>` is `uvx --from 'clarus-tracer[db] @ <python.url>' clarus-setup db --apply`
(with `pipx` and no `uvx`: `pipx run --spec 'clarus-tracer[db] @ <python.url>' clarus-setup db --apply`).
With neither `uvx` nor `pipx`: `python3 -m venv ~/.cache/clarus-setup && ~/.cache/clarus-setup/bin/pip install -q 'clarus-tracer[db] @ <python.url>'`, then
`~/.cache/clarus-setup/bin/clarus-setup` replaces `uvx --from … clarus-setup` in every command, `<DB_APPLY>` included.

- If this skill's `version` (top of this file) is lower than `skill.min_version`, tell the user to update the skill
  (the README of github.com/withclarus-ai/skills) and stop.
- If `python` or `node` is `null`, that package isn't available right now: say so and skip that language.
- Another Clarus site (the user was given an address other than app.withclarus.ai): fetch `packages.json` from it; its
  commands carry `CLARUS_URL=…`. Production then also needs `CLARUS_INGEST_URL=<ingest_url>` (not a secret).

If the installer hasn't run on this laptop (no `clarus-connect` skill under `~/.claude/skills`, or the user says so),
tell them to run it in their own terminal first, in this repo: `curl -fsSL https://app.withclarus.ai/install | sh`.
It signs them in and shows the org's keys once in their browser, for their secret store.

## 1. Choose the services and read their references

Services are folders with a `pyproject.toml`, `requirements*.txt` or `package.json` that run as a process. Set up every
one that runs the AI agent, its tools or its background jobs; skip libraries, test fixtures and front-end-only apps.
Ask only if you truly can't tell. Clarus supports Python (3.9+) and Node/TypeScript.

Load **only** the reference files that match, from `references/` next to this file:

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

Before you change a file, ask once: **"Does your agent call other services of yours that live in other repos? Tell me
their folders."** Name the ones you can see: a host in the code or the compose file (such as `stay-tools:4402`) with a
folder of that name beside this repo. "No" is an answer. For each folder named, do step 2 in it too, before any step 3,
so the setup guide knows every repo from the start.

## 2. Apply

1. Run `<PY_SETUP> --yes --json` (Python services) and `<NODE_SETUP> --yes --json` (Node), in the repo root. Read
   `services`, `changed_files` and `next_steps`. Say `imported`. Put `CLARUS_SETUP_FROM=guide` in front of both: then
   they print no key or database steps. Pass on none of the `keys` and `database` steps in the answer either: the setup
   guide in the user's browser shows them when it is their turn.
   - `cannot_record` in the answer (exit code 9): tell the user that sentence, change nothing, open no pull request, stop.
   - `not_recorded`: tell the user each of its lines, as written, before any edit.
   - `database.status` `not_needed` (the app reaches its database only through Supabase): skip step 4 and run
     `<ANY_SETUP> guide --db other`, so the site's setup guide doesn't wait for a login.
2. **Start the tracer** as the reference file says: the start lines at the very top of the entry file (the `entry`
   step's best candidate), or `clarus-run` in front of the start command. Use `clarus-run` for multi-process servers
   (`uvicorn --workers N`, `gunicorn`, Node `cluster`).
3. **Background jobs** from the `job` steps: wrap each one (`workers.md`).
4. **Conversations**: if the `conversation` step says `none`, follow `conversations.md`.
5. **Any other step** except `keys` and `database` (steps 4 and 5 below): make the edit it names, or if only the user can
   do it, tell them at the end. The user may not have seen these: the installer doesn't print them.

One line per service: `added the tracer to <service> (<file>)`.

## 3. Check it records, on this machine

Without `CLARUS_API_KEY` the tracer sends nothing and needs no key: with `TAPE_DIR=.tapes` it writes what it records to
`.tapes/` in the folder the service runs in. So:

1. Remove old recordings: `<ANY_SETUP> clean`. Install what setup added before you start a service, with the project's
   own tool (`pip install -r requirements.txt` in the service's environment, `uv sync`, `poetry install`, `npm install` (or pnpm, yarn, bun);
   a Docker build does it by itself), or the start fails because `clarus_tracer` or `clarus-run` isn't there.
2. Start each service the way it's normally started locally (its README, `package.json` scripts, `Procfile`, compose),
   **without** `CLARUS_API_KEY` in its environment (`env -u CLARUS_API_KEY TAPE_DIR=.tapes …`), send it one real request that reaches every traced service (or run its
   usual test conversation; for a worker, enqueue one job), then stop it.
   Read each answer: a 4xx or 5xx, or an error in the text, is not a pass, even if the check prints ✓ (it counts requests,
   not good answers). Then read the service's log, fix what our change broke, and send it again. If it fails without our
   change too, say so in one line, with the status, and don't call the check passed.
   Services that run in Docker write inside their container: start them with a throwaway compose override that sets
   `TAPE_DIR: /clarus-tapes` and mounts `./.tapes:/clarus-tapes` for each one (delete the override after). Never rebuild
   or replace a running app: run it as `docker compose -p clarus-check …` (map other host ports where they clash), with
   no env file that holds production's secrets, and end with `docker compose -p clarus-check down`.
   On macOS, if a service starts with gunicorn, put `no_proxy='*'` in front of that one start command, for this check only
   (its workers can crash while recording, in a macOS proxy lookup; Linux is fine). Never write it into their files or config.
3. Run `<ANY_SETUP> check --local`. It prints `✓ <service> 1 request · 3 model calls · 12 SQL · its name in Clarus: <name>` or
   `✗ <service> recorded nothing`, and exits 0 when every service with the tracer recorded something. A `✓` with `0 requests` means the
   service started but no request reached it yet: send one that does, and run the check again.
4. Fix each ✗ (`troubleshooting.md`) and repeat. If a line says that two services have one name, put the `TAPE_SERVICE=…` it gives into
   that service's own Dockerfile or its own entry in the compose file (in this pull request; never in an env file the services share), start it with that and check again. A `✓` passes; if the check also says `No SQL was recorded`, that is
   not a failure: tell the user in one line, and if the code reads a database, send a request that reads it and check
   again. `No model call was recorded` is different: if the request reached the agent's model, do not pass over it. Find
   where the call runs (an `asyncio.create_task` the reply doesn't wait for, or a queue worker: wrap it in `job()`, `workers.md`; not
   FastAPI's `BackgroundTasks`, which is recorded with its request; a child program such as the Claude Agent SDK: tell the user Clarus can't record it yet) and check again; if it stays, say so plainly
   in your last message. Then delete the recordings, which hold raw, unmasked data: `<ANY_SETUP> clean`.

If a service does not start or answer because no model key is set here, say so in one line with the next step: they
set it in their own terminal and start the service there with `env -u CLARUS_API_KEY TAPE_DIR=.tapes …`, or skip the
check for that service. Never ask for the key, and never build a stand-in model.

If a service can't start here (it needs cloud resources you don't have), say so in one line and move on: production is
the real check (step 7).

## 4. The read-only database login (Postgres)

Clarus needs it: replays see the rows the agent read only through it. If the agent's database isn't Postgres, say that
Clarus supports Postgres only for now, run `<ANY_SETUP> guide --db other`, and skip this step. Otherwise follow
`postgres-readonly.md`. **With a setup guide, print no SQL and no key lines:** its steps 3 and 4 show them; say in one
line that the guide has them, and go on to the pull request without waiting. Without one: you have no terminal, and `<DB_APPLY>` refuses to run without one (a safety confirm): run
`<ANY_SETUP> db` yourself to print the SQL, show it, and ask the user to run `<DB_APPLY>` in their own terminal or to
run that SQL as their database admin. Wait for them to say it's done.

## 5. The keys in production

Production reads `CLARUS_API_KEY`, `SANITIZER_KEY` and `CLARUS_DATABASE_URL` from its secret store. The first two are
shown once in the user's browser; `db --apply` showed the third once in their terminal. Follow `deploy.md`: find where
this repo deploys from its files, and run `<ANY_SETUP> guide --platform <name>` with its platform's name from
`deploy.md`'s table. What it prints says where the first two are, so name that one place, never both:
- `told the setup guide` (or that the guide didn't take it): in the setup guide on their Clarus site, step 4, **Show my keys**.
- `no setup guide on this laptop`: on the page the installer opened in their browser when they signed in.

With a setup guide, print no SQL and no key lines and go on (the guide says where they go). Without one:
tell the user the exact place or command for that platform, with placeholders, never values. Ask the user to confirm all three are there. Never ask for a
value.

## 6. Open the pull request

1. A branch: `git switch -c clarus/connect` (another name if it exists).
2. Commit only the changes Clarus needs: step 2's files **and the changes the installer left uncommitted** (the tracer
   dependency in the package or requirements files and their lock files: without it the app does not start). Run
   `git status` and read each change; nothing else, and never `.tapes/` or `.env`. A message such as `Add the Clarus tracer`.
3. Say `opening PR`, push, and open it: `gh pr create --title "Add the Clarus tracer" --body "<description>"` (GitHub) or
   the platform's equivalent. The description, written first, lists the services, the files changed, and the keys
   production needs (by name only). Without `gh` or a remote, leave the commit on the branch, say how to open the PR, and
   give the user the description to paste.

Once it's open, run `<ANY_SETUP> guide --pr <its https URL>`.

The `guide` commands tell the user's setup guide (on the Clarus site) a step's progress: names and links only, never a
key. Without a setup guide on this laptop they print so and do nothing; never stop or retry over one.

## 7. Other repos, then finish

With more than one repo, do the work in EACH repo: the tracer, the local check and a pull request. Do the database login
and the keys once, where the services run in the same place: no second SQL, no second login. There is one API key and
one `SANITIZER_KEY` per org; a repo that deploys to a different place needs them there too (`deploy.md`, "Another repo").

**With a setup guide** (a `guide` command said `told the setup guide`), your last message is at most 8 lines: each pull
request's link; one line on what it changes; "Go back to the setup guide in your browser. It shows the rest, one step at
a time."; "Don't merge before its step 4 is done"; and only what the guide cannot know: the command that opens this
database's console (from the repo, for example `docker compose exec db psql -U <user> <database>`; never a password).
No SQL, no key lines, no deploy block.

**Without one**, finish with a short summary: the PRs, what was checked here, what the user still does (merge, deploy, the keys in the
secret store), and: **setup is done when the setup guide on https://app.withclarus.ai says "You're set up": each service
is receiving, the database is connected and its first copy is complete** (it starts by itself, 10 minutes at most;
chats from before it replay only with the rows they touched themselves).
