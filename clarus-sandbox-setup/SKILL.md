---
name: clarus-sandbox-setup
description: Sets up the Clarus sandbox for the AI agent in this repo, so one recorded production conversation can be replayed on this laptop with `clarus replay <id>`. Finds each service's code with git, decides which services run for real and which are answered from the recording, builds their images, runs 2–3 test replays, asks ONE confirm question and saves `.clarus/world.json` in the repo. Use when the user runs /clarus-sandbox-setup, says "set up the Clarus sandbox", or a replay prints "run the sandbox setup skill". Safe to run again: it keeps what works and handles only what changed.
metadata:
  version: 0.1.0
---

# Set up the Clarus sandbox in this repo

The Clarus tracer already records the user's agent in production (that was the tracer setup skill, `/clarus-connect`).
This skill prepares the other half: a sealed copy of their system on this laptop, where one recorded conversation runs
again and gets a verdict. **The command `clarus sandbox-setup` does all the work. You run it, read its JSON, ask the user
the few things only they can answer, and run it again.** You decide nothing yourself about which service is real or mocked.

Words: **real** = the service's own code runs in a container. **Mocked** = Clarus answers for it from the recording.
**Setup file** = `.clarus/world.json` in the agent's repo; teammates get it through git.

## Rules
- **Never read a `.env` file, and never ask for, print or pass a secret.** A setting's value is passed only when it is a
  plain, non-secret value (a region, a feature switch, a name). If the user offers a key or a password, say Clarus does
  not need it and do not pass it.
- **Never edit their code, their Dockerfiles or their git history.** The only file this skill adds is
  `.clarus/world.json`. Do not commit for the user unless they ask; tell them to commit it.
- **Ask ONE confirm question** (step 4). Ask something else only in the three cases of step 3.
- Every `clarus sandbox-setup` call can take minutes (it builds images and runs replays). Do not interrupt it.
- When a step fails, say which step, quote the one sentence the tool printed, and say what to do. Never skip a step silently.
- Run every command from the agent's repo folder (the one whose `origin` is the agent's repo).

## 0. Check the laptop
Run `clarus --version`, `docker ps`, `git rev-parse --show-toplevel`, and fetch
`https://app.withclarus.ai/install/packages.json` (use the user's Clarus site instead if they were given another).

- **`clarus` missing, or `clarus --version` fails** (versions before 0.1.1 don't have it): the command isn't installed or
  is too old. Ask the user to run the Clarus installer in their own terminal, in this repo:
  `curl -fsSL https://app.withclarus.ai/install | sh`. It installs the `clarus` command (Node 22 or newer) and this skill.
- **Older than `clarus.min_version`** in `packages.json`: the same installer updates it. Tell the user, then stop.
- **This skill's `version` (top of this file) is lower than `skills.clarus-sandbox-setup.min_version`**: the skill
  itself is out of date. The installer updates it too.
- If Docker is not running, ask them to start it. Replays need Docker; the setup can't run without it.

## 1. Recordings to test with (do this BEFORE the first draft)
The setup tests itself on 2–3 recorded conversations, and on a new laptop it cannot start before one recording is
pulled: `clarus sandbox-setup` then exits 3 with "no org is cached: run clarus pull first, or give --org <org>".
- Ask the user for the ids of 2 or 3 recent conversations (Clarus gives them each id; an id looks like
  `conv_eab17155bbb4`). One that went wrong and one that went well is the best pair. Run `clarus pull <id>` for each.
- If `clarus pull <id>` says "you are not signed in", ask the user to run `clarus login` in their own terminal (it needs
  a code approved in their browser), then pull again.
- If they have a folder of bundle files from Clarus and no sign-in: `clarus pull <id> --from <folder> --org <org>`, and add
  `--from <folder> --org <org>` (the same org) to every `clarus sandbox-setup` call below (the folder must hold `map.json`).
If the draft of step 2 later says `setup.tests.source` is `"none"`, no pulled recording could be used: every real service
is then marked "not tested yet". Say so, and offer to pull one more.

## 2. The draft
Run `clarus sandbox-setup --json` (plus `--from <folder> --org <org>` if step 1 used them). It writes nothing in the repo. Read the
one JSON line; everything is under `setup`:
- `services[]`: each service with `boundary` (`real` / `mocked`: what the FILE will hold), `reason.text`, `tests[]`,
  `image`, `today` (`real` / `mocked`: what THIS laptop runs now), and sometimes `mocked_today`. **A service with
  `mocked_today` is MOCKED today although its `boundary` says `real`** (the cause can change, so the file does not freeze
  it); `mocked_today.when` says when it runs for real. Take the Real and Mocked lists you show the user from
  `confirm.real` and `confirm.mocked` (they hold today's split, the same as `today`), never from `boundary` alone.
- `outside`: hosts answered from the recording; `no_tracer[]` holds lines such as "notify.internal has no tracer: if it
  is your service, run the tracer setup skill in its repo".
- `settings.from_repo[]` (values found in the repo; `checked: false` = not checked against production),
  `settings.no_value[]` (names with no value anywhere in the repo).
- `needs_login[]`, `needs_repair[]`, `warnings[]`, `notes[]`, `confirm.question` (`null` once the file is written or
  up to date: then there is nothing to ask), `next` (the next step in words).
Exit 3 with `error` = the setup cannot start (too early: no service map yet; Docker; no place to save the file). Tell the
user the sentence and stop.

## 3. The only three reasons to ask before the confirm question
Handle each, then run the draft again with the new flags (keep every flag you already use).
1. **A build needs a login** (`needs_login[]`: a private package registry). Ask, per service, exactly:
   for npm: "<service> needs your npm login to build. May Clarus lend this laptop's `~/.npmrc` to the install step of
   that service's builds?" · for pip: "… lend this laptop's `~/.netrc` (the logins of every host in it), `pip.conf` and
   `uv.toml` …?" Then say: "The files are mounted for that step only; they are not copied into an image or into the
   setup file. The yes stays for this service on this laptop until you remove its line from
   `~/.clarus/build-logins.json`." Yes → add `--allow-login <service>=npm` (or `=pip`). No → leave it; that service is
   mocked, and say so.
2. **A setting has no value in the repo** (`settings.no_value[]`). Ask for each plain value, e.g. "What is `RATE_REGION`
   of `pricing` in production? (not a secret)". Add `--setting <service>.<NAME>=<value>`. If the command refuses a value
   as a secret, tell the user and go on without it.
3. **Git cannot read a service's code** (`needs_repair[]` with kind `code_access`, or a service whose `reason.text`
   names a repo and how to get access). Tell the user that sentence once. If they have the repo somewhere else on the
   laptop, add `--repo <service>=<folder>`. Otherwise go on: the service is mocked until they have access.

**A build that fails for the commit itself** (`needs_repair[]` kind `build` or `schema`): you may propose ONE small
repair from its `text` and the Dockerfile that was built (`~/.clarus/setup/<org>/images/<service>/Dockerfile`): a missing system package (`--package <service>=<debian-package>`), a
start command (`--start <service>=<command>`), a database migration command (`--migrate <db>=<command>`) or a schema
file (`--schema-file <db>=<path in the repo>`). Run the draft again with it; the command builds and proves it, and saves
it only when it works (`repairs[].proven`). If one repair does not work, stop repairing: the service is mocked, with the
reason. Never try a second guess on the same service without telling the user.

## 4. The ONE confirm question
Show the user, short:
- **Real:** each service and how it was tested ("answers as production did" / "not tested yet").
- **Mocked:** each service with its `reason.text`; for `mocked_today` add "it runs for real when <when>".
- **Answered from the recording:** outside APIs and the model; pass on each `no_tracer` line.
- **Values taken from the repo** and whether they were checked against production; values they gave.
- Every `warnings[]` and `notes[]` line.
Then ask `confirm.question` as printed ("Real: … Mocked: … Save this setup file in the repo?").
- "Mock X" or "run X for real" → add `--mock <service>` / `--real <service>` and run the draft again (the agent itself
  always runs for real; `--mock <the agent>` is wrong use: exit 64 with one sentence, nothing written). Show the new split and ask again.
- Yes → step 5.

## 5. Save
Run the SAME command as the last draft, with `--yes` in place of `--json`. It writes only the split the user just saw; if
anything changed in between, it prints a new question and writes nothing: go back to step 4.
Its last two lines are `wrote <path>: commit this file …` and `next: clarus replay <id>`. If it wrote nothing because
the split changed, its last line is `to save this split, run: …`: show the new split, ask again, then run that command. Tell the user: "Commit `.clarus/world.json`. Your teammates' setup then asks nothing and decides nothing again; it
builds the images and runs the test replays."

## 6. First replay
Run `clarus replay <id>` for one of the pulled conversations and read the VERDICT line to the user (it starts with one
of the words below; a line `planned <id> (no plan was saved; …)` comes before it):
- `FAIL` = the recorded code shows the recorded failure again (the incident is reproduced). `REPLAYED` = a conversation
  no rule flagged ran the same again. `DIFFERS` / `NOT VERIFIED` / `DIDN'T REPRODUCE` = an honest "this run cannot say";
  the reason lines say exactly why. `COULDN'T RUN` = the replay could not start; the first reason says what to fix.
- To test a fix: change the agent's code in the working folder, then `clarus replay <id> --code dirty:<agent service>`.
  `FIXED` = the failure is gone and every answer the change got is known. `NOT VERIFIED (passed)` = the rule passes, but
  one thing is unknown; the first reason names it. Often: the change sent a mocked service a call the recording has no
  answer for (`… got no answer (rung 5), first: <call>`). Tell the user this is the honest word, not an error: a service
  with its own database is mocked in this version (a recording holds one database), and Clarus does not invent its answer.

## When to run this skill again
- A replay prints "the system changed since the sandbox setup: run the sandbox setup skill" (a new service, a new
  database, a Dockerfile that moved, a build that worked and fails now).
- A service got a tracer (the tracer setup skill ran in its repo and it deployed), or you got access to a repo that
  Clarus could not read: until this skill runs again, that service stays mocked in replays.
A second run asks nothing when nothing changed, and writes the same file.
