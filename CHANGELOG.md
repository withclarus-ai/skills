# Changelog

Each skill's version is in its `SKILL.md` (`metadata.version`). Clarus's
`https://app.withclarus.ai/install/packages.json` names the oldest version it still answers correctly
(`skill.min_version`); an older copy tells you to update.

## clarus-connect 0.1.0 (unreleased)

- First version: the `/clarus-setup` skill the Clarus installer has shipped, renamed so it isn't confused with the
  `clarus-setup` program, split into a main file and per-framework references, and reading the current packages from
  `packages.json` instead of a version fixed at install time.
