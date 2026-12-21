# Conversation ids

Clarus groups one chat's turns (each its own request) into a conversation, so a whole conversation can be replayed.
The tracer finds the id itself, in this order:

1. **The URL**: group 1 of `TAPE_CONVERSATION_PATH`, default `/(?:sessions|conversations)/([^/?]+)`. So
   `POST /conversations/abc123/messages` needs nothing.
2. **The response body**: a JSON `conversation_id` or `conversationId` field.
3. **The code**: `set_conversation(id)` (Python) / `setConversation(id)` (Node), called during the request.

The dry run's `conversation` step says which applies: `url`, `body` or `none`.

## When it says `none`

- If another traced service calls this one, nothing to set: its calls join the caller's conversation. (For example a
  `/tools/{name}` route of a service the agent calls.) The steps below are for an entry service, the one a person or
  a client calls first.
- If the routes carry the id under another name (`/chats/{chat_id}`, `/threads/:id`), set the environment variable
  the step suggests, for example `TAPE_CONVERSATION_PATH=/(?:chats)/([^/?]+)`, in the service's environment (locally and in production).
- Otherwise call it where the handler knows the id, as early as possible in the request:

```python
from clarus_tracer import set_conversation
set_conversation(body.session_id)
```

```ts
import { setConversation } from "clarus-tracer";
setConversation(req.body.threadId);
```

- For work in a background job, pass the id to `job(...)` (`workers.md`).
- If the agent has no idea of a conversation (one-shot requests), skip this: each request stands alone.
