# Django

Incoming requests are recorded with no code change once the tracer is running: the tracer hooks Django's WSGI
handling.

- **`clarus-run`** in front of the start command is simplest:
  `clarus-run gunicorn myproject.wsgi:application`, or `clarus-run python manage.py runserver` locally.
- **Or the two lines** first in `wsgi.py` (production) and `manage.py` (local runs), before
  `get_wsgi_application()` and Django's imports.

Under an ASGI server (`asgi.py` with uvicorn), read `fastapi.md` for the server side.

Management commands that do real work (`python manage.py send_reminders` from cron) run outside a request: wrap their
`handle()` body in `with job("send-reminders"):` (`workers.md`). Celery tasks: `workers.md`.
