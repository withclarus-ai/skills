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

**Wrap ONE item of work, never the poll loop.** Every `job(...)` call is recorded as its own conversation, so a
wrapper around a loop that wakes up and looks for work records one empty conversation for every wake-up, and the
work is hidden inside it. Put the wrapper inside the loop, around what happens for one row or one message.

Before (wrong: one `job` for the whole loop, a conversation for every tick, even when nothing was due):

```python
while True:
    with job("reminder-poller"):          # wraps the poll itself
        for r in due():
            send(r)
    time.sleep(30)
```

After (right: a `job` for each reminder; a tick with nothing due records nothing):

```python
while True:
    for r in due():
        with job("send-reminder"):         # wraps one item of work
            send(r)
    time.sleep(30)
```

```ts
// Node: the same shape
setInterval(async () => {
  const rows = await due();
  for (const r of rows) await job("send-reminder", () => send(r));
}, 30_000);
```

**A poller that claims a batch and updates it in one transaction** (`SELECT … FOR UPDATE SKIP LOCKED`, send, then `updateMany` /
`UPDATE … WHERE id = ANY(…)`) has no per-row work: the item is the batch. Wrap the one claim-and-send unit of a tick **that had work**.
An empty tick is not a job, so do not let it start one:

```ts
// Node: claim, then wrap what happens to the claimed batch (inside the transaction is fine)
setTimeout(async function tick() {
  await prisma.$transaction(async (tx) => {
    const due = await tx.$queryRaw`SELECT id FROM reminders WHERE status = 'pending' AND run_at <= now() LIMIT 20 FOR UPDATE SKIP LOCKED`;
    if (due.length === 0) return;                       // an empty tick: no job
    await job("send-reminders", async () => {           // one job for the batch
      await send(due);
      await tx.reminder.updateMany({ where: { id: { in: due.map((d) => d.id) } }, data: { status: "sent" } });
    });
  });
  setTimeout(tick, 5000);
}, 5000);
```

A `job()` around a transaction or inside one is fine for the tracer (tested for Node with a real Postgres): around it, the claim, the send and the
update are one conversation with one transaction; inside it, the job is its own conversation and holds only what runs inside it, so the claim
before it is not in it. Pick the shape you want recorded: to have the claim in the conversation, check cheaply whether anything is due first
(`SELECT 1 … LIMIT 1`), and open the job around the whole transaction only when it is.

A queue worker (`new Worker(...)`, `@shared_task`) already hands your handler one item: wrap the handler, as above.
Clarus lists a conversation that starts from a job under "Jobs" in Traces. It is recorded, but it is not counted
as a conversation and cannot be replayed yet.

Use short, stable names: they group runs of the same job in Clarus. If the job belongs to a chat, pass the
conversation id: Python `job("reply", conversation_id=cid)`, Node `job("reply", fn, conversationId)`.

The dry run's `job` steps also list a `timer:` line for each `setInterval(` and for a `setTimeout(fn, ms)` that starts the same `fn` twice in a file
(the self-rescheduling poller). Not every timer polls for work (a heartbeat, a cache sweep does not): wrap the unit of work in the ones that do. In
Python, look for `while True:` with `time.sleep(`, `asyncio.sleep(`, or a scheduler call: the dry run does not list those.
The dry run's `job` steps find these in files that import the library: celery (`@shared_task`, `@app.task`), rq
(`.enqueue(`), dramatiq (`@dramatiq.actor`), arq (`class WorkerSettings`), apscheduler (`.add_job(`,
`.scheduled_job(`), huey; Node bullmq (`new Worker(`), agenda (`.define(`), node-cron (`.schedule(`).

Python `asyncio.create_task(` / `ensure_future(` is listed too. A task the reply doesn't wait for (a webhook that answers at
once and works on) records **nothing** after the reply unless wrapped: put `@job("name")` on the function it runs. Leave a
task that the request awaits. `BackgroundTasks` (FastAPI, Starlette) needs no wrapper: it is recorded with its request. In
`job()` the chat becomes a job, which can't be replayed. (In Node, a promise started by a request is recorded without this.)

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
