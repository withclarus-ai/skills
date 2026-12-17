# Node / TypeScript services

Package: `clarus-tracer`. `clarus-setup --yes` adds it to `package.json` with the project's package manager, pointing
at the package URL from `packages.json`. It also gives the app the `clarus-run` command.

## Starting the tracer: pick one

**A. One import, first in the entry file (ES modules)**

```ts
import "clarus-tracer/register";
// …the app's other imports after it
```

It must be the first statement (after a shebang, comments and directives). The `entry` step of the dry run names the
file; for a build that runs `dist/…`, put it in the source file that compiles to it.

**B. In the start command (no code change; required for a CommonJS entry)**

```sh
node --import clarus-tracer/register dist/server.js
npx clarus-run node app.js
npx clarus-run npm start
```

A CommonJS entry (`.cjs`, or `.js` without `"type": "module"`) must use B; the dry run says so.

## The API, for what the tracer can't infer

```ts
import { setConversation, setUser, job, step } from "clarus-tracer";

setConversation(id);                          // when the id isn't in the URL or the response body (conversations.md)
setUser(userId);
await job("drain-webhooks", () => drain());   // background work outside any request (workers.md)
await step("handle event", () => handle(evt));// optional: nest this work's SQL and HTTP under one span
```

## Settings (environment)

Same as Python: `CLARUS_API_KEY` (turns sending on), `SANITIZER_KEY` (the masking key; without it nothing is sent),
`TAPE_CONVERSATION_PATH`, `CLARUS_SNAPSHOT=off`.

## What's recorded

The inbound request and reply; every SQL statement with its parameters and rows (Postgres, MySQL), Mongo and Redis;
outbound HTTP with bodies through `fetch`, `node:http` / `https` and undici (so axios, got, the AWS SDK and the model
SDKs). Work outside a request (timers, queue consumers) is recorded only inside `job()`.
