# Python services

Package: `clarus-tracer` (import name `clarus_tracer`), Python 3.9 or newer. `clarus-setup --yes` adds it to the
service with the project's tool (`uv add`, `poetry add`, or an edit of `pyproject.toml` / `requirements.txt`), pointing
at the package URL from `packages.json`. It also gives the app the `clarus-run` command.

## Starting the tracer: pick one

**A. `clarus-run` in front of the start command (no code change; preferred for servers with workers)**

```sh
clarus-run uvicorn app:app --port 8000
clarus-run gunicorn -k uvicorn.workers.UvicornWorker -w 4 app:app
clarus-run python -m my_agent
poetry run clarus-run uvicorn app:app     # with a launcher, clarus-run goes right before the app's own command
```

It loads the tracer first in the app's process and in the workers uvicorn and gunicorn fork or spawn. Change the
command where it is defined: Dockerfile `CMD` / `ENTRYPOINT`, Procfile, compose `command:`, a start script.

A launcher that execs the app is fine before `clarus-run` (`poetry run`, `pipenv run`, `ddtrace-run`,
`opentelemetry-instrument`). One that starts the app as a child process and waits for it leaves the app untraced: put
`clarus-run` after it.

**B. Two lines at the top of the entry file**

```python
import clarus_tracer
clarus_tracer.start()
```

These must be the first statements (after an optional docstring and `from __future__` imports), before the app imports
its libraries. `clarus-setup check` fails if they aren't first. The `entry` step of the dry run names the file.

Use A, not B, with `uvicorn --workers N`: the two lines alone have been seen to record no incoming requests there.

## The API, for what the tracer can't infer

```python
from clarus_tracer import set_conversation, set_user, job, step, wrap_asgi, wrap_wsgi

set_conversation("conv_123")      # when the id isn't in the URL or the response body (conversations.md)
set_user("user_9")

@job("nightly-reminders")          # background work: without job() its SQL and HTTP aren't recorded (workers.md)
async def run(): ...

with step("match payment"):        # optional: groups the calls under a named span
    ...

app = wrap_asgi(app)               # only if the server isn't uvicorn, Flask or Django (those need nothing)
```

`job` and `step` work as decorators and as context managers, sync and async.

## Settings (environment)

| variable | |
|---|---|
| `CLARUS_API_KEY` | turns sending on; unset, nothing is sent to Clarus |
| `SANITIZER_KEY` | the masking key; without it nothing is sent |
| `TAPE_CONVERSATION_PATH` | regex; group 1 of the request URL is the conversation id. Default `/(?:sessions\|conversations)/([^/?]+)` |
| `CLARUS_SNAPSHOT=off` | this process never takes the nightly database snapshot |
| `CLARUS_STATE_DIR` | where learned values are kept, encrypted (default `~/.cache/clarus`) |

`/health`, `/healthz`, `/ready` and `/metrics` are never recorded.
