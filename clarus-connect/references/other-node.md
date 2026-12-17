# Next.js, NestJS, Hapi, serverless and edge

Be honest with the user here: these are not what the tracer is tested with today.

- **NestJS, Hapi, a Next.js custom or standalone server** (a long-running Node process): incoming requests go through
  Node's `http` server, so start the tracer in the start command (`node --import clarus-tracer/register …` or
  `clarus-run`), as in `typescript.md`. Errors are recorded only when the app logs them (`console.error`, pino, winston)
  or the process crashes, not from the framework's own error handling.
- **Serverless or edge functions** (Vercel functions, AWS Lambda, Cloudflare Workers, Next.js edge routes): not
  supported or tested. Don't change the app's runtime or deploy target to make it fit. Tell the user, and suggest they
  contact the Clarus team (help@withclarus.ai) about their setup.

If the agent itself runs as a separate long-running service (a Node or Python API the frontend calls), set up that
service instead; that's where the conversations happen.
