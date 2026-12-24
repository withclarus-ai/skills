# Clarus skills

Agent skills that connect your AI agent to [Clarus](https://withclarus.ai): record production conversations, masked
inside your app, and replay them in a sealed sandbox to test a fix before it ships.

| Skill | What it does |
|---|---|
| [`clarus-connect`](clarus-connect/SKILL.md) | Adds the Clarus tracer to your agent's repo, marks background jobs, checks it records on your laptop, sets up the read-only database login with you, and opens a pull request |
| [`clarus-sandbox-setup`](clarus-sandbox-setup/SKILL.md) | Sets up the sandbox on your laptop, once per repo, so a recorded conversation can be replayed with `clarus replay <id>`: runs `clarus sandbox-setup`, asks you one confirm question, and saves `.clarus/world.json` |

## Use it

You need a Clarus account (sign up at [app.withclarus.ai](https://app.withclarus.ai)).

**One command (recommended).** In your repo, in your own terminal:

```sh
curl -fsSL https://app.withclarus.ai/install | sh
```

It signs you in through the browser, which shows your org's keys once for you to put in your production secret
store (nothing is saved on your laptop), adds the tracer dependency, installs both skills for Claude Code, and installs the `clarus` command (Node 22+; it asks first). Then, in
your coding agent, run `/clarus-connect`. Once recordings arrive, run `clarus login` and `/clarus-sandbox-setup` to
replay them on your laptop (replays need Docker).

**More than one repo.** Your org has one API key and one `SANITIZER_KEY`, and every repo and service uses the same
two, kept in one shared secret that every service reads. `/clarus-connect` asks for your other repos and sets each one
up the same way. The installer never replaces your org's key unless you run it with `--replace-key`.

**Claude Code, from this repo:**

```
/plugin marketplace add withclarus-ai/skills
/plugin install clarus@clarus-skills
```

Then run `/clarus:clarus-connect`, and later `/clarus:clarus-sandbox-setup` (plugin skills carry the plugin's name in
front). The sandbox skill needs the `clarus` command, which the one-command install above provides.

**Any coding agent** (Cursor, Codex, Windsurf, and others): paste this prompt:

```
Connect this repo to Clarus by following
https://raw.githubusercontent.com/withclarus-ai/skills/main/clarus-connect/SKILL.md
and the files in its references/ folder as it points to them. Never print, commit or ask me to paste a key.
```

Or copy the `clarus-connect` folder into your agent's skills folder (`.claude/skills/`, `.agents/skills/`, …).

## What `/clarus-connect` will do

- Add the `clarus-tracer` dependency and the build-file edits `clarus-setup` makes (Dockerfiles, CI).
- Start the tracer: two lines at the top of your entry file, or `clarus-run` in front of your start command.
- Wrap background jobs in `job("name")` so they're recorded too.
- Check, on your laptop and with no key, that each service records (`clarus-setup check --local`), then delete those
  local recordings.
- Have you run `clarus-setup db --apply` in your own terminal: it shows the SQL for a read-only Postgres login, runs it
  only with your yes (or gives you the SQL for your database admin), and shows the login's URL once, for your secret store.
- Tell you where your platform keeps production's secrets, by name only.
- Open a pull request with the changes, then ask about your other repos.

## What `/clarus-connect` won't do

- Read, print, log, commit or ask you for a key or a database password.
- Merge the pull request: you review and merge it.
- Change your business logic, control flow, API responses, runtime or deploy target.
- Run anything that shows or asks for a secret: those commands run in your own terminal.
- Deploy anything. It tells you which secrets production needs; you add them.

## What `/clarus-sandbox-setup` will and won't do

- It runs `clarus sandbox-setup`, which finds each service's code with git, decides which services run for real and
  which are answered from the recording, builds their images and test-replays 2 or 3 recorded conversations.
- It asks you **one** confirm question, and only with your yes saves `.clarus/world.json` in your repo. That is the only
  file it adds; it never edits your code, your Dockerfiles or your git history, and doesn't commit unless you ask.
- It never reads a `.env` file and never asks for, prints or passes a secret.
- Replays run on your laptop, in Docker. `clarus` downloads the recordings from Clarus and, when you're signed in, sends
  Clarus one summary per replay (service names, commits, what ran for real, the verdict); the `clarus` README lists
  exactly what leaves your laptop. Your model API key is never sent to Clarus.

## What Clarus records, and what's masked

The tracer records what your agent does while it handles a request or a marked job: the incoming request and reply,
SQL statements with their parameters and the rows they returned, outside HTTP calls (including model APIs) with their
bodies, Mongo, MySQL and Redis calls. Health checks (`/health`, `/ready`, …) are skipped.

Masking happens **inside your app, before anything is sent**, keyed with your `SANITIZER_KEY`. The installer makes
that key on your machine, with your org's first API key; Clarus never receives it. Values from fields that say what they hold (names, emails, phone
numbers, addresses), emails, phone and card numbers by their shape, access codes and passwords by their field or a
phrase, secret URL parameters, and names in free text found by name lists and cues are replaced with stable fakes, so
the same person is the same fake everywhere.

Masking is pattern- and field-based, so it can miss things: a secret in free text with no cue, a code in a column whose
name doesn't say so, a name a process never read, or a password written into the definition of a table, view or function. The tracer's own documentation lists these cases. Review what
Clarus shows you for your data, and tell us what it misses: help@withclarus.ai.

## The tracer packages

The skill fetches the current tracer packages' addresses, versions and SHA-256 hashes from
`https://app.withclarus.ai/install/packages.json` each time it runs, so it never installs a stale version. The packages
are served from `app.withclarus.ai/downloads/`.

## License

MIT, see [LICENSE](LICENSE).
