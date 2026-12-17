# Deploy

Tell the user, plainly:

1. **Commit the code changes** (dependency, start lines or `clarus-run`, `job` wrappers, build files). Never commit
   `.env`.
2. **Put the keys in production's settings** (the host's environment variables or secret manager):
   `CLARUS_API_KEY`, `SANITIZER_KEY`, and `CLARUS_DATABASE_URL` if they made the read-only login.
   - Use the **same `SANITIZER_KEY` in every service and process** (API, workers, cron): it's what makes the same
     person the same masked value everywhere.
   - `SANITIZER_KEY` is made on their machine (kept in `~/.clarus-sanitizer-key`) and Clarus never receives it. If it
     is lost, a new one works from then on, but masked values made with the old one won't match the new ones.
3. **Every process that runs the agent's code needs the tracer started**: the web service and each worker or
   scheduled job (`workers.md`).
4. **After the deploy**, the Setup page on app.withclarus.ai shows production data arriving.

The tracer reads the commit it runs from the usual variables (Render, Railway, Vercel, Heroku, AWS CodeBuild,
CircleCI, GitHub Actions and others set them), or `GIT_COMMIT` if the build passes it in. `clarus-setup` adds the
build-time step for Dockerfiles and CI that need it.

If the agent runs on serverless or edge functions, read `other-node.md` first.
