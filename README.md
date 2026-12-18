# Clarus skills

Agent skills that connect your AI agent to [Clarus](https://withclarus.ai): record production conversations, masked
inside your app, and replay them in a sealed sandbox to test a fix before it ships.

| Skill | What it does |
|---|---|
| [`clarus-connect`](clarus-connect/SKILL.md) | Adds the Clarus tracer to your agent's repo, marks background jobs, helps set up an optional read-only database login, and checks that data arrives |
| [`clarus-sandbox-setup`](clarus-sandbox-setup/SKILL.md) | Sets up the sandbox on your laptop, once per repo, so a recorded conversation can be replayed with `clarus replay <id>`: runs `clarus sandbox-setup`, asks you one confirm question, and saves `.clarus/world.json` |

## Use it

You need a Clarus account (sign up at [app.withclarus.ai](https://app.withclarus.ai)).

**One command (recommended).** In your repo, in your own terminal:

```sh
curl -fsSL https://app.withclarus.ai/install | sh
```

It signs you in through the browser, saves your keys in `.env` (and makes sure git ignores it), adds the tracer
dependency, installs both skills for Claude Code, and installs the `clarus` command (Node 22+; it asks first). Then, in
your coding agent, run `/clarus-connect`. Once recordings arrive, run `clarus login` and `/clarus-sandbox-setup` to
replay them on your laptop (replays need Docker).

**More than one repo.** Your org has one API key and one `SANITIZER_KEY`, and every repo and service uses the same
two. Run the same command in each repo: on a laptop that already set up a repo it reuses the saved keys
(`~/.clarus/credentials`, readable only by you) with no sign-in. On another laptop, first put the two keys in the
repo's `.env`, from your team's secret store or another repo's `.env`. The installer never replaces your org's key
unless you run it with `--replace-key`. In production, keep the two keys in one shared secret every service reads.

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
and the files in its references/ folder as it points to them. Ask me before editing anything.
```

Or copy the `clarus-connect` folder into your agent's skills folder (`.claude/skills/`, `.agents/skills/`, …).

## What `/clarus-connect` will do

- Check that your keys are in `.env` and that git ignores it, by name only; it never reads or prints their values.
- Run the `clarus-setup` program as a dry run and show you every file and line it would change, then wait for your yes.
- Add the `clarus-tracer` dependency and the build-file edits `clarus-setup` makes (Dockerfiles, CI).
- Start the tracer: two lines at the top of your entry file, or `clarus-run` in front of your start command.
- Wrap background jobs in `job("name")` so they're recorded too.
- Show you SQL for an optional read-only Postgres login, for you or your database admin to run.
- Run `clarus-setup check` and help you confirm that the first data arrived.

## What `/clarus-connect` won't do

- Read, print, log, commit or ask you for a key or a database password.
- Edit anything before you approve the plan.
- Change your business logic, control flow, API responses, runtime or deploy target.
- Run the installer for you (it asks you to approve a sign-in in your browser).
- Deploy anything. It tells you which settings to add in production; you add them.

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
name doesn't say so, or a name a process never read. The tracer's own documentation lists these cases. Review what
Clarus shows you for your data, and tell us what it misses: help@withclarus.ai.

## The tracer packages

The skill fetches the current tracer packages' addresses, versions and SHA-256 hashes from
`https://app.withclarus.ai/install/packages.json` each time it runs, so it never installs a stale version. The packages
are served from `app.withclarus.ai/downloads/`.

## License

MIT, see [LICENSE](LICENSE).
