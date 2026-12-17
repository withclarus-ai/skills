# Background work: queues, schedulers, workers, cron scripts

The tracer records work that happens inside an incoming request on its own. Work outside a request (a queue worker,
a scheduled job, a cron script) records **nothing** unless it is wrapped in `job("name")`. Agents often do their real
work here, so look for it even when the dry run lists no `job` steps.

## Wrap each job

Python (decorator or context manager, sync or async):

```python
from clarus_tracer import job

@shared_task
@job("summarize-ticket")
def summarize_ticket(ticket_id): ...

with job("nightly-reminders"):
    send_reminders()
```

Node:

```ts
import { job } from "clarus-tracer";

new Worker("emails", async (j) => job("send-email", () => sendEmail(j.data)));
```

Use short, stable names: they group runs of the same job in Clarus. If the job belongs to a chat, pass the
conversation id: Python `job("reply", conversation_id=cid)`, Node `job("reply", fn, conversationId)`.

The dry run's `job` steps find these in files that import the library: celery (`@shared_task`, `@app.task`), rq
(`.enqueue(`), dramatiq (`@dramatiq.actor`), arq (`class WorkerSettings`), apscheduler (`.add_job(`,
`.scheduled_job(`), huey; Node bullmq (`new Worker(`), agenda (`.define(`), node-cron (`.schedule(`).

## Start the tracer in the worker process too

A worker is its own process: the tracer must start there as well.

- **Compose**: a service that runs the same image with its own `command:` (for example `worker`) does not get the
  app's start command. Put `clarus-run` in front of that `command:` too. The dry run's `entry` step names these
  services; `clarus-setup check` fails while one is untraced.
- **Celery / rq / dramatiq workers**: `clarus-run celery -A proj worker`, `clarus-run rq worker`, and so on.
- **Cron scripts**: `clarus-run python scripts/send_reminders.py`, plus `job(...)` around the work.

## The masking catch

The tracer masks names it has learned from the data it reads. A process that only writes (an API that queues a job
for a worker to process) can't mask a name it never read, so make sure the worker, where the data is read, is traced.
Use the same `SANITIZER_KEY` in every process and service.
