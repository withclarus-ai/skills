# Express, Koa, Fastify, plain Node http servers

Incoming requests are recorded through Node's `http` server once the tracer is running, so any of these needs only the
start step from `typescript.md`: `import "clarus-tracer/register";` first in the entry file, or
`node --import clarus-tracer/register` / `clarus-run` in the start command.

These are the frameworks the tracer is tested with (Express 4 and 5, Koa, Fastify, plain `http.createServer`). For
them, an exception that ends a request with a 5xx is also recorded as a crash; a 4xx is not.

**Node `cluster`**: start the tracer in the start command (`clarus-run` or `--import`) so every worker loads it.

**TypeScript built to `dist/`**: put the import in the source file (`src/server.ts`) that compiles to the file
`scripts.start` runs, and check it stays the first import after the build.
