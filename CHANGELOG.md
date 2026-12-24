# Changelog

Each skill's version is in its `SKILL.md` (`metadata.version`). Clarus's
`https://app.withclarus.ai/install/packages.json` names the oldest version it still answers correctly
(`skill.min_version`); an older copy tells you to update.

## Unreleased

- `clarus-connect` 0.2.6: says that masking can miss some values, and that a password written into the definition of a table, view or
  function is masked where we recognise it.
- `clarus-connect` 0.2.6: on a Mac, a gunicorn service is started with `no_proxy='*'` for the local check only (its
  workers can crash while recording); `check --local` says so when such a service recorded nothing.
- `clarus-connect` 0.2.6: a laptop with no Node, or with neither `uv` nor `pipx`, has a command for every step.
- `clarus-connect` 0.2.6: what setup added is installed before the local check starts a service.
- `clarus-connect` 0.2.5: recordings are removed with `clarus-setup clean`; an app that needs a model key this laptop
  lacks is said in one line with the next step (no key asked for, no stand-in model); a local check with no SQL is told to
  the user and still passes.
- `clarus-sandbox-setup` 0.3.3: where to change the split now names the page's words ("Change for this run"); a `clarus` older than the site's `min_version` (now the version the site serves) is asked
  to update and the setup goes on; only a missing `clarus` stops it. A newer one is not mentioned. A login or code access the agent itself needs:
  the skill says that nothing is saved and the sandbox can't run until then (it said the service is mocked and the setup is
  saved, which is true only for other services). It no longer starts a replay at the end: its last line is the command's own next step
  (`clarus open INC-<number>`, or nothing yet).
- `clarus-connect` 0.2.4: before it changes a file it asks about services in other repos; each repo gets the tracer, the
  local check and a pull request, and the database login and keys are done once.
- `clarus-connect` 0.2.3: `troubleshooting.md`: a lost database password (`clarus-setup db --apply` again keeps the login's password
  unless you type `new password`).
- `clarus-sandbox-setup` 0.3.2: the verdict words of `clarus replay` as an engineer now reads them (`PASSED · not verified: …`,
  `NOT FIXED`, `NOT TESTED`, `BUG DIDN'T HAPPEN AGAIN`). The stored words and exit codes did not change.
- `clarus-connect` 0.2.2: wording from the third-agent walk (G1, G3, G5; G2 is in the program). `workers.md`: a poller that claims a batch
  and updates it in one transaction (wrap the claim-and-send unit of a tick that had work, never an empty tick; a `job()` around a
  transaction or inside one is fine, tested), and the dry run now lists `timer:` lines for `setInterval` and a self-rescheduling
  `setTimeout`. `postgres-readonly.md`: what a TLS-only database needs (nothing added; what the reader does by default; how to require
  or check it), and that for a database reachable only inside the customer's network the SQL route is the way. The program's key lines now follow
  what the installer knows about the org's keys (never "make one" for an org that has one). Minimum version stays 0.2.0.
- `clarus replay` exit codes: a reproduction is now 0 for REPRODUCED and 2 for UNVERIFIED REPRODUCTION (it was 1 for FAIL); a script that reads exit 1 as "reproduced" must change.
- `clarus-connect` 0.2.1: wording from the onboarding walk. Step 3 sends one request that reaches every traced service, and a
  `✓` with `0 requests` means started, not reached. Step 4 says what a coding agent does with no terminal: print the SQL with
  `clarus-setup db`, and ask the user to run `db --apply` in their own terminal (or the SQL as their admin). `conversations.md`:
  a service another traced service calls needs no conversation setting.
- `clarus-sandbox-setup` 0.3.1: wording only. The split is decided before the build (SANDBOX_FLOW §2); the team changes it in the
  laptop console's Sandbox page (Services table); the hosted page is read-only.
- `clarus-sandbox-setup` 0.3.0: the gate (5 finished conversations, same line as `clarus replay`); the model key line of the
  report and the one command `clarus key set <NAME>` the user runs in their own terminal (never through Claude); setup merges
  into the team's file and reports a split change instead of applying it; the report is saved with the team file. Needs
  `clarus` 0.1.49.
- `clarus-sandbox-setup` 0.2.0: asks no questions. It runs `clarus sandbox-setup --json`, which saves the team's setup for
  the agent on the Clarus console (one file per agent, every engineer uses it; nothing is written in the repo) and sets up
  only that agent's own services. The skill shows the end report and asks only for the two consent cases: lending a build
  login (the result names the exact `--allow-login` command) and a repo the git login cannot read. Needs `clarus` 0.1.9
  (`--agent`). The master sets `skills.clarus-sandbox-setup.min_version` when 0.1.9 ships.

## Plugin 0.3.0

- `clarus-connect` 0.2.0: keys live in production's secret store, never on the laptop: the installer's browser page
  shows them once. The skill no longer asks before editing (the pull request it opens is the review), checks with no
  key that each service records (`clarus-setup check --local`), has the user run `clarus-setup db --apply` in their own
  terminal for the read-only database login (required for Postgres), names where the user's platform keeps secrets,
  opens the pull request, then asks about the app's other repos. Quiet output: one line per thing done. It tells the
  user's setup guide on the Clarus site the PR's link and the platform (`clarus-setup guide`, names only).
  `packages.json`'s `skill.min_version` is 0.2.0: earlier copies look for keys in `.env`.

## Plugin 0.2.1

- `clarus-connect` 0.1.1: one API key and one `SANITIZER_KEY` per org, reused by every repo. Step 0 explains how the
  installer finds them (this repo's `.env` or the environment, then the keys saved on this laptop, then a sign-in that
  never replaces the org's key unless asked). `references/deploy.md`: one shared secret for every service.

## Plugin 0.2.0

- Adds `clarus-sandbox-setup` 0.1.0: the skill that sets up replays on the laptop, moved here from the `clarus`
  package so both skills ship the same way. It now checks `clarus --version` (the command 0.1.1 or newer) and its own
  version against `https://app.withclarus.ai/install/packages.json` first.

## clarus-connect 0.1.0

- First version: the `/clarus-setup` skill the Clarus installer has shipped, renamed so it isn't confused with the
  `clarus-setup` program, split into a main file and per-framework references, and reading the current packages from
  `packages.json` instead of a version fixed at install time.
