# Deploy

Production reads three values from its secret store (the platform's environment variables or secret manager), the
same in every service of the org:

| Name | From | Notes |
|---|---|---|
| `CLARUS_API_KEY` | shown once in the user's browser: the setup guide's step 4, or the installer's sign-in page | one per org; Clarus keeps only a scrambled copy |
| `SANITIZER_KEY` | made in that same browser page, never sent to Clarus | the store is its only copy: the same one everywhere |
| `CLARUS_DATABASE_URL` | printed once by `clarus-setup db --apply`; by hand: `postgresql://clarus_ro:<password>@<host>:5432/<database>` | the read-only `clarus_ro` login |
| `CLARUS_INGEST_URL` | only for a Clarus site other than app.withclarus.ai | not a secret |

**Keep them in one shared secret** that every service reads, rather than a copy per service: a replaced key then
changes in one place.

## Where they go

Look at the repo's files to see where it deploys, then tell the user the place, with the names and no values. They put
the values in themselves: in the platform's dashboard, or a command in **their own terminal** (never this chat).

`guide --platform` takes the name in brackets.

| File | Platform | Where |
|---|---|---|
| `vercel.json`, `.vercel/` | Vercel (`vercel`) | Project → Settings → Environment Variables (Production), or `vercel env add <NAME> production` |
| `fly.toml` | Fly.io (`fly`) | `fly secrets set <NAME>=…` (it prompts nothing: type it in their own terminal) or the dashboard's Secrets |
| `Procfile`, `app.json` | Heroku (`heroku`) | Settings → Config Vars, or `heroku config:set <NAME>=…` |
| `railway.json`, `railway.toml` | Railway (`railway`) | the service's Variables tab (a shared variable for all services) |
| `render.yaml` | Render (`render`) | an Environment Group linked to every service |
| Terraform, CDK, `task-definition.json` with `secrets` | AWS (`aws`) | Secrets Manager or SSM Parameter Store, referenced by the task |
| Kubernetes manifests | Kubernetes (`kubernetes`) | one `Secret` mounted with `envFrom` by every deployment |
| `.github/workflows/*` deploying with secrets | GitHub Actions (`github-actions`) | Settings → Secrets and variables → Actions |
| `doppler.yaml` | Doppler (`doppler`) | the project's production config |
| compose with `env_file` | their server (`server`) | the env file on the server, outside git |

Google Cloud is `gcp` (Secret Manager), Azure is `azure` (Key Vault), anything else `other`. Not sure? Ask the user where
production's other secrets live, and use the same place.

## Another repo

The same org, so the same `CLARUS_API_KEY` and `SANITIZER_KEY`. Deployed to the same place: nothing to do. Deployed
somewhere else: the user copies both from where the first repo's services read them into the new place, themselves.
Clarus can't show the API key again; if nobody has it any more, the Setup page's Replace makes a new one (and the old
one stops working everywhere).

## Then

1. The user merges the pull request and deploys.
2. **Every process that runs the agent's code needs the tracer started**: the web service and each worker or scheduled
   job (`workers.md`).
3. The Setup page shows each service as **receiving** within about a minute of its first request, and the database as
   **connected**. Setup is done when the guide says **"You're set up"**: that also waits for the first copy of the database
   (it starts by itself, 10 minutes at most), unless copies are off or the database isn't Postgres.

The tracer reads the commit it runs from the usual variables (Render, Railway, Vercel, Heroku, AWS CodeBuild,
CircleCI, GitHub Actions and others set them), or `GIT_COMMIT` if the build passes it in. `clarus-setup` adds the
build-time step for Dockerfiles and CI that need it.

If the agent runs on serverless or edge functions, read `other-node.md` first.
