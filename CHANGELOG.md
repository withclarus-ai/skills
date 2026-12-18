# Changelog

Each skill's version is in its `SKILL.md` (`metadata.version`). Clarus's
`https://app.withclarus.ai/install/packages.json` names the oldest version it still answers correctly
(`skill.min_version`); an older copy tells you to update.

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
