# FastAPI, Starlette, uvicorn, gunicorn

Incoming requests are recorded with no code change once the tracer is running: the tracer hooks uvicorn's ASGI
handling (FastAPI, Starlette, and gunicorn's uvicorn workers).

- **One process** (`uvicorn app.main:app`): either start method from `python.md` works. With the two lines, they go
  first in the module uvicorn loads (`app/main.py` for `app.main:app`).
- **Several workers** (`uvicorn --workers N`, `gunicorn -w N -k uvicorn.workers.UvicornWorker`): use
  `clarus-run` in front of the command. Each worker streams on its own.
- **`--reload` in development**: `clarus-run` also covers the app restarted by the reloader.

Where to change the command: the Dockerfile `CMD`, a Procfile `web:` line, a compose `command:`, or a start script.

```dockerfile
CMD ["clarus-run", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

The server must be uvicorn (directly or as gunicorn's worker class) for this to be automatic. With hypercorn, daphne or
another ASGI server, wrap the app instead: `app = wrap_asgi(app)`.
