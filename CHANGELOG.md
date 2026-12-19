# Changelog

Each skill's version is in its `SKILL.md` (`metadata.version`). Clarus's
`https://app.withclarus.ai/install/packages.json` names the oldest version it still answers correctly
(`skill.min_version`); an older copy tells you to update.

## Unreleased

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
