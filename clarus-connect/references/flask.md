# Flask

Incoming requests are recorded with no code change once the tracer is running: the tracer hooks Flask's WSGI
handling.

- **`clarus-run`** in front of the start command: `clarus-run gunicorn app:app`, `clarus-run flask run`.
- **Or the two lines** first in the module that creates `app = Flask(__name__)`, before `from flask import …`.

With gunicorn and several workers, prefer `clarus-run`. Another WSGI framework (not Flask or Django) needs
`app = wrap_wsgi(app)`.
