---
name: clarus-sandbox-setup
description: Sets up the Clarus sandbox for the AI agent in this repo, so one recorded production conversation can be replayed on this laptop with `clarus replay <id>`. Finds each service's code with git, decides which services run for real and which are answered from the recording, builds their images, runs 2–3 test replays, and saves the team's setup on the Clarus console. It asks no questions. Use when the user runs /clarus-sandbox-setup, says "set up the Clarus sandbox", or a replay prints "run the sandbox setup skill". Safe to run again: it keeps what works and handles only what changed.
metadata:
  version: 0.3.2
---

# Set up the Clarus sandbox for this agent

The Clarus tracer already records the user's agent in production (that was the tracer setup skill, `/clarus-connect`).
This skill prepares the other half: a sealed copy of their system on this laptop, where one recorded conversation runs
again and gets a verdict. **The command `clarus sandbox-setup` does all the work and asks nothing. You run it, show the
user its end report, and ask only for the two things in step 4.** You decide nothing yourself about which service is real
or mocked.

Words: **real** = the service's own code runs in a container. **Mocked** = Clarus answers for it from the recording.
**Team setup** = the one setup file for this agent, kept on the Clarus console. Every engineer of the org uses it; the
command saves it there. Nothing is written in the repo.

## Rules
- **Never read a `.env` file, and never ask for, print or pass a secret.** A setting's value is passed only when it is a
  plain, non-secret value (a region, a feature switch, a name). **The one exception is not yours to handle:** the model key.
  If the report says a model key is missing, show its one command (`clarus key set <NAME>`) and tell the user to run it in
  their own terminal: they type the value there, hidden. Never ask them to tell you the key, never run that command yourself,
  never put a key in a file or a flag.
- **Setup needs 5 finished conversations in the org's map** (the same gate as `clarus replay`). Below that the command stops
  with "needs 5 finished conversations; has N": say that line and stop; do not try to work around it.
- **Setup never rewrites the team's split by itself.** If the report has `split change not applied` lines, show them: the team
  changes its split in the laptop console's Sandbox page (the Services table); the hosted page is read-only.
- **Never edit their code, their Dockerfiles or their git history.**
- **Ask no question while the command runs.** The only questions are the two consent cases in step 4.
- `clarus sandbox-setup` can take minutes (it builds images and runs replays). Do not interrupt it.
- When a step fails, say which step, quote the one sentence the tool printed, and say what to do.
- Run every command from the agent's repo folder (the one whose `origin` is the agent's repo).

## 0. Check the laptop
Run `clarus --version`, `docker ps`, and fetch `https://app.withclarus.ai/install/packages.json` (use the user's Clarus
site instead if they were given another).
- **`clarus` missing, or older than `clarus.min_version`** in `packages.json`: ask the user to run the Clarus installer in
  their own terminal: `curl -fsSL https://app.withclarus.ai/install | sh`. Then stop.
- **This skill's `version` is lower than `skills.clarus-sandbox-setup.min_version`**: the installer updates it too.
- If Docker is not running, ask them to start it.
- If `clarus` says "you are not signed in", ask the user to run `clarus login` in their own terminal (it needs a code
  approved in their browser). Then go on.

## 1. Run it
Run `clarus sandbox-setup --json`. Add `--conversation <id>` (repeat it) only when the user gave ids of recorded
conversations to test with; without ids the command uses the recordings of this agent that it can pull.
It does, in order: checks the tools on this laptop; reads the service map and keeps only this agent's own services; finds
each service's code (your clone, else a clone Clarus makes with your git login); decides the split before the build
(the agent real; outside APIs mocked; the team's own services real when they can run, mocked otherwise, with the reason);
builds each real service (their Dockerfile, else Clarus's template); runs 2–3 silent test replays (a service that does
worse than production is mocked, with the reason); and saves the team setup on the console.

If the map holds more than one agent and the command cannot tell which one this folder is for, it exits 64 and lists the
agents. Run it again with `--agent <name>` (the user's pick: ask one short question, or use the one whose repo is this folder).

## 2. Read the result
The last line of stdout is one JSON line; everything is under `setup`:
- `phase`: `written` = saved on the console · `unchanged` = the team setup already holds exactly this · `draft` = NOT saved
  (see `needs_repair`: the agent itself cannot run yet).
- `team`: `{ agent, version, saved }`. `adopted` is set when a teammate saved first: their file is used, and the command
  said so. Run it again to test their file.
- `services[]`: `boundary`, `today`, `reason.text`, `tests[]`, `image`, `mocked_today`. Take the Real and Mocked lists from
  `confirm.real` and `confirm.mocked`. `confirm.question` is always `null`: nothing is asked.
- `outside`, `settings` (`no_value[]` = names with no value anywhere in the repo), `warnings[]`, `notes[]`, `next`.
- `needs_login[]` (each has the exact `command` to lend the login) and `needs_repair[]`.
Exit 3 = the setup could not finish (Docker, no map yet, the agent cannot run: nothing was saved). Exit 64 = a wrong
flag or an unknown agent. Tell the user the printed sentence and what to do.

## 3. Repairs: a build that fails for the commit itself
Applies to `needs_repair[]` of kind `build` or `schema`. You may propose ONE small repair from its `text` and the
Dockerfile that was built (`~/.clarus/setup/<org>/images/<service>/Dockerfile`): a missing system package
(`--package <service>=<debian-package>`), a start command (`--start <service>=<command>`), a database migration command
(`--migrate <db>=<command>`) or a schema file (`--schema-file <db>=<path in the repo>`). Run `clarus sandbox-setup --json`
again with the repair added (keep every flag you already use, including `--agent`); the command builds and proves it,
and saves it only when it works (`repairs[].proven`). If one repair does not work, stop repairing: the service is mocked,
with the reason. Never try a second guess on the same service without telling the user. Never edit their code.
Also here: a plain, non-secret value for a name in `settings.no_value[]` goes in with
`--setting <service>.<NAME>=<value>`; ask the user for it only if they can answer in one line. If the command refuses a value as a secret, tell
the user and go on without it.

## 4. The end report, and the only two things to ask
Show the user, short, from the result:
- **Saved:** "The team setup for <agent> is saved on the Clarus console (version <version>). Every engineer's sandbox
  uses it." (`unchanged`: "was already up to date"; `adopted`: "<name> saved it first; theirs is used").
- **Real:** each service and how it was tested ("answers as production did" / "not tested yet").
- **Mocked:** each service with its `reason.text`; for `mocked_today` add "it runs for real when <when>".
- **Answered from the recording:** outside APIs and the model; pass on each `no_tracer` line.
- Every `warnings[]` and `notes[]` line.
Then ask ONLY these two, and only when they apply:
1. **A build needs a login** (`needs_login[]`: a private package registry). Say: "<service> needs your npm login to
   build, so it is mocked for now. May Clarus lend this laptop's `~/.npmrc` to the install step of that service's builds?"
   (pip: "…`~/.netrc` (the logins of every host in it), `pip.conf` and `uv.toml`…"). Add: "The files are mounted for that step
   only; they are not copied into an image or into the setup file. The yes stays for this service on this laptop until you
   remove its line from `~/.clarus/build-logins.json`." Yes → run the `command` the result printed (it holds the exact
   `--allow-login <service>=npm`). No → leave it: that service stays mocked.
2. **Git cannot read a service's code** (`needs_repair[]` kind `code_access`). Tell the user the sentence once. If they
   have the repo somewhere else on this laptop, run again with `--repo <service>=<folder>`. If they need access, say what
   access to ask for. Until then the service is mocked; the setup is already saved.
Never ask "is this split right?". If the user wants a service changed, they change it for the team in the laptop console's Sandbox page (the Services table; the hosted page is read-only), or for one run with `clarus replay <id> --mock <service>` / `--real <service>`.

## 5. First replay
Run `clarus replay <id>` for one of the pulled conversations (`next` names one) and read the VERDICT line to the user (it
starts with one of the words below; a line `planned <id> (…)` may come before it):
- `REPRODUCED` = the recorded code shows the recorded failure again (the incident is reproduced; exit 0).
  `REPLAYED` = a conversation no rule flagged ran the same again. `DIFFERS` = it did not. `BUG DIDN'T HAPPEN AGAIN` =
  the recorded code did not show the failure here; this is not a sign that the bug is gone. `COULDN'T RUN` = the replay
  could not start; the first reason says what to fix.
- A result Clarus cannot vouch for reads as what the run saw, then `· not verified:` and one cause, for example
  `REPRODUCED · not verified: …`. This is the honest word, not an error. `NOT TESTED: …` = nothing was judged.
- To test a fix: change the agent's code in the working folder, then `clarus replay <id> --code dirty:<agent service>`.
  `FIXED` = the failure is gone and every answer the change got is known (a change that removes the failing step, with
  no new action in its place, also reads `FIXED`). `PASSED · not verified: …` = the rule held, but Clarus cannot vouch
  for the run; a service with its own database is mocked in this version, and Clarus does not invent its answer.
  `NOT FIXED` / `BROKE SOMETHING ELSE` = your change still fails, or breaks another rule. `STILL BROKEN · not
  verified: …` = it broke in a run Clarus cannot vouch for.
- `verdict.json` and `--json` keep the stored words (`UNVERIFIED REPRODUCTION`, `FAIL`, `NOT VERIFIED`,
  `DIDN'T REPRODUCE`); the exit codes are the same as before.

## When to run this skill again
- A replay prints "the system changed since the sandbox setup: run the sandbox setup skill" (a new service, a new
  database, a Dockerfile that moved, a build that worked and fails now).
- A service got a tracer, or you got access to a repo that Clarus could not read: until this skill runs again, that
  service stays mocked in replays.
A second run asks nothing when nothing changed, and saves nothing.
