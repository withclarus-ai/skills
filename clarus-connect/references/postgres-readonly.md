# The read-only database login (Postgres)

With `CLARUS_DATABASE_URL` set in production, the tracer also keeps the rows each request touched (masked) and takes a
masked snapshot (the first within about 10 minutes of connecting, then nightly), so a replay sees the data the agent
saw. The login is read-only, enforced by Postgres: the tracer refuses a superuser or a login that can write.

## Steps

0. You (the coding agent) have no terminal, and `<DB_APPLY>` refuses to run without one. Run `<ANY_SETUP> db` yourself: it
   prints the SQL (no password, no connection) and changes nothing. Show it to the user, then ask them to either run
   `<DB_APPLY>` in their own terminal (step 1), or run that SQL as their database admin (below).
1. Tell the user to open **their own terminal** (not this chat, and not with `!`), in this repo, and run:

   ```sh
   <DB_APPLY>
   ```

   What it does, so you can tell them in two lines:
   - It uses the app's own database URL (`DATABASE_URL` or the like, from the environment or a `.env`) if that login
     can create logins. If not, it offers: paste an admin's URL (**hidden**: not shown or saved), or print the SQL to
     send to their database admin, or stop.
   - It shows the exact SQL (it creates `clarus_ro`: read-only, at most 5 connections, a 15-minute query limit, read
     access), and runs it only if they answer yes. The password is generated and never shown, but inside the URL.
   - It checks the new login is read-only, then shows `CLARUS_DATABASE_URL=…` **once**, for them to put in production's
     secret store.
2. Wait for the user to say it's done. Say `database login made`.

If the admin will run the SQL instead (they chose "send to my admin"): the admin picks the password and the user puts
`CLARUS_DATABASE_URL=postgresql://clarus_ro:<password>@<host>:5432/<db>` in the secret store themselves. Continue; the
Setup page shows the database as connected after the deploy.

If the production database is reachable only from inside their network, `db --apply` can't reach it from the laptop:
the user runs `<DB_APPLY>` where the app runs (`docker compose exec app …`, a bastion host), or sends `<ANY_SETUP> db`'s
SQL to their admin.

Never ask for the password or a URL, never write either into any file, never print the URL.

## Options (environment)

- `CLARUS_SNAPSHOT=off`: this process never takes the nightly snapshot (for example on all but one service).
- `CLARUS_LEARN_FROM_DB=0`: this process doesn't read names from the database for its masking.
