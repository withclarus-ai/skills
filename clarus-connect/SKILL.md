---
name: clarus-connect
description: Connects the AI agent in this repo (and the app's other repos) to Clarus (withclarus.ai) so its production conversations are recorded, masked inside the app, for replaying and testing fixes later. Adds the Clarus tracer, marks background jobs, checks it records on this machine, sets up the read-only database login with the user, and opens a pull request. Use when the user runs /clarus-connect, says "connect Clarus", "set up Clarus", or is onboarding to Clarus.
metadata:
  version: 0.2.2
---

# Connect this repo to Clarus

Clarus records what an AI agent does in production (the requests it answers, the SQL it runs with the rows it read,
the outside APIs and models it calls), masked inside the app before anything leaves it, so a conversation that went
wrong can be rebuilt and replayed later. Your job: put the Clarus tracer into the code, prove it records on this
machine, get the read-only database login made, and open a pull request. The user merges and deploys it.

Two different things share the word "setup": **this skill** (`/clarus-connect`, instructions for you) and the
**`clarus-setup` program** (inside the tracer package; it edits dependency and build files, checks, and makes the
database login). You run the program; it never edits application code, you do.

## Rules

- **Never print, paste, log or commit a key or a password**, and never ask the user to paste one into this chat.
  `CLARUS_API_KEY`, `SANITIZER_KEY` and `CLARUS_DATABASE_URL` belong in production's secret store, which the user fills
  themselves. Never read `.env` files. Never put a key on this laptop: the local check needs none.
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

## 2. Apply

1. Run `<PY_SETUP> --yes --json` (Python services) and `<NODE_SETUP> --yes --json` (Node), in the repo root. Read
   `services`, `changed_files` and `next_steps`. Say `imported`.
2. **Start the tracer** as the reference file says: the start lines at the very top of the entry file (the `entry`
   step's best candidate), or `clarus-run` in front of the start command. Use `clarus-run` for multi-process servers
   (`uvicorn --workers N`, `gunicorn`, Node `cluster`).
3. **Background jobs** from the `job` steps: wrap each one (`workers.md`).
4. **Conversations**: if the `conversation` step says `none`, follow `conversations.md`.
5. **Any other step** except `keys` and `database` (steps 4 and 5 below): make the edit it names, or if only the user can
   do it, tell them at the end. The user may not have seen these: the installer doesn't print them.

One line per service: `added the tracer to <service> (<file>)`.

## 3. Check it records, on this machine

Without `CLARUS_API_KEY` the tracer sends nothing and needs no key: it writes what it records to `.tapes/` in the folder
the service runs in. So:

1. Remove old recordings: `rm -rf .tapes */.tapes`.
2. Start each service the way it's normally started locally (its README, `package.json` scripts, `Procfile`, compose),
   **without** `CLARUS_API_KEY` in its environment (`env -u CLARUS_API_KEY …`), send it one real request that reaches every traced service (or run its
   usual test conversation; for a worker, enqueue one job), then stop it.
   Services that run in Docker write inside their container: start them with a throwaway compose override that sets
   `TAPE_DIR: /clarus-tapes` and mounts `./.tapes:/clarus-tapes` for each one (delete the override after).
3. Run `<ANY_SETUP> check --local`. It prints `✓ <service> 1 request · 3 model calls · 12 SQL` or `✗ <service>
   recorded nothing`, and exits 0 when every service with the tracer recorded something. A `✓` with `0 requests` means the
   service started but no request reached it yet: send one that does, and run the check again.
4. Fix each ✗ (`troubleshooting.md`) and repeat. Then delete the recordings, which hold raw, unmasked data:
   `rm -rf .tapes */.tapes`.

If a service can't start here (it needs cloud resources you don't have), say so in one line and move on: production is
the real check (step 7).

## 4. The read-only database login (Postgres)

Clarus needs it: replays see the rows the agent read only through it. If the agent's database isn't Postgres, say that
Clarus supports Postgres only for now, run `<ANY_SETUP> guide --db other`, and skip this step. Otherwise follow
`postgres-readonly.md`. You have no terminal, and `<DB_APPLY>` refuses to run without one (a safety confirm): run
`<ANY_SETUP> db` yourself to print the SQL, show it, and ask the user to run `<DB_APPLY>` in their own terminal or to
run that SQL as their database admin. Wait for them to say it's done.

## 5. The keys in production

Production reads `CLARUS_API_KEY`, `SANITIZER_KEY` and `CLARUS_DATABASE_URL` from its secret store. The first two are
shown once in the user's browser; `db --apply` showed the third once in their terminal. Follow `deploy.md`: find where
this repo deploys from its files, and run `<ANY_SETUP> guide --platform <name>` with its platform's name from
`deploy.md`'s table. What it prints says where the first two are, so name that one place, never both:
- `told the setup guide` (or that the guide didn't take it): in the setup guide on their Clarus site, step 4, **Show my keys**.
- `no setup guide on this laptop`: on the page the installer opened in their browser when they signed in.

Then tell the user the exact place or command for that platform, with placeholders, never values. Ask the user to confirm all three are there. Never ask for a
value.

## 6. Open the pull request

1. A branch: `git switch -c clarus/connect` (another name if it exists).
2. Commit only the changes Clarus needs (step 2's files, nothing else; never `.tapes/` or `.env`), with a message such as
   `Add the Clarus tracer`.
3. Say `opening PR`, push, and open it: `gh pr create --fill` (GitHub) or the platform's equivalent. Without `gh` or a
   remote, leave the commit on the branch and say how to open the PR.

The PR's description lists the services, the files changed, and the keys production needs (by name only). Once it's
open, run `<ANY_SETUP> guide --pr <its https URL>`.

The `guide` commands tell the user's setup guide (on the Clarus site) a step's progress: names and links only, never a
key. Without a setup guide on this laptop they print so and do nothing; never stop or retry over one.

## 7. Other repos, then finish

Ask once: **"Does this app have other repos (another service, a worker)?"** For each folder the user names: `cd` there
and run the steps from 0 again. Its keys are the same (one API key and one `SANITIZER_KEY` per org); if it deploys to a
different place than this repo, it needs them there too (`deploy.md`, "Another repo").

Finish with a short summary: the PRs, what was checked here, what the user still does (merge, deploy, the keys in the
secret store), and: **after the deploy, the setup guide (or the Setup page, https://app.withclarus.ai) shows each service
as receiving and the database as connected.** That is the proof it works.
