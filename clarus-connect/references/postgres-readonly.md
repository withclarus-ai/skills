# The read-only database login (Postgres)

Optional, recommended. With `CLARUS_DATABASE_URL` set, the tracer also keeps the rows each request touched (masked)
and takes a masked snapshot (the first within about 10 minutes of connecting, then nightly), so a replay sees the data the agent saw. Unset, the tracer still records
requests, SQL and outside calls; replays just can't see the rest of the database.

The login is read-only, enforced by Postgres: `clarus-setup check` refuses a superuser or a login that can write.

## Steps

1. Run `<ANY_SETUP> db`. It prints the SQL, filled in with the app's database name (and for Postgres 13 or older, the
   right GRANTs). Show it to the user. It creates `clarus_ro` with a connection limit, read-only transactions, a
   statement timeout, and read access.
2. A database admin runs it, connected to the app's database, **choosing the password themselves**.
3. The user puts `CLARUS_DATABASE_URL=postgresql://clarus_ro:<password>@<host>:5432/<db>` in `.env` and in production's
   settings, themselves.
4. Run `<ANY_SETUP> check`: it connects and reports `OK read-only: Postgres <version>, <size>, <n> tables`.

Never ask for the password, never write it (or a placeholder with it) into any file, never print the URL.

## Options (environment)

- `CLARUS_SNAPSHOT=off`: this process never takes the nightly snapshot (for example on all but one service).
- `CLARUS_LEARN_FROM_DB=0`: this process doesn't read names from the database for its masking.

If `check` says it can't reach the database from the laptop (a private network), that's expected: run
`clarus-setup check` where the app runs (`docker compose exec app …`), or skip the connection check locally.
