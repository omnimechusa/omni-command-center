Set up my Omni board. I am {{name}}, {{email}}, role {{role}}. Board: {{url}}. Use Claude only; I have no Codex.

1. Confirm my Microsoft 365 connector is connected as {{email}}. If missing: Claude Settings > Connectors > Microsoft 365 > Connect, sign in with my Omni account and allow access. Read my profile at SharePoint OmniMech/Documents/Open Construction Projects/Claude outputs/boards/people/{{email}}.json. If absent, ask Tom to create my board and stop setup. Never read Tom's assistant folder, boards/cc, finance, Accounting, spend, or another person's profile/data.

2. All writes must stay inside Open Construction Projects/Claude outputs/boards/people/{{email}}/. Mail, calendar and To Do use my own delegated Microsoft sign-in, never another mailbox. QuickBooks and BuildOps are GET-only. Never send mail. Any email output is a draft. Never store credentials.

3. Create my Microsoft To Do list “Waiting on others” if missing using my own Microsoft 365 connection. Keep other people's actions there with person and due date. Use my profile's todoList for my own actions.

4. Create these cloud-only scheduled tasks (no PC dependency):
QUEUE RUNNER, on-click task named “{{name}} board queue”: Read boards/people/{{email}}/inbox.json. Process only status=new entries, idempotently. kind=newchat starts a chat in projectId/project; a chat ID continues that chat. Mark working before starting and done with chat/newChat/reply/doneAt on success, error with a short nonsecret cause on failure. Never auto-process desk-pending/deferUntilDesk items; present those at the next desk session. Read-modify-write only my own queue, preserving all other docs. Never send an email.
CHAT REFRESH, named “{{name}} board chats”, daily and on click: enumerate my chats updated in 14 days, preserve distinct IDs. Write my chats.json as [id,title,project,updatedAt,claudeSeat,personalTag,[seat],{human:lastUserMessage,assistant:lastAssistantReply}]. Include both messages, not only the title. Update my chats-meta.json with UTC updated and seatUpdatedAt. Preserve parking.json and inbox.json.
Also handle kind=refresh-chats by running CHAT REFRESH. Copy my own Outlook signature to my sig.json when available; never copy Tom's. Use your task scheduler's on-demand trigger for the queue; if only scheduled triggers exist, use a five-minute queue check that does nothing when no new entries exist. No computer automation unless I explicitly provide a PC link later.

In my queue runner, accept a projectId only if it belongs to my own accessible Claude projects; otherwise resolve or create my own project by project name. Never open another person's project from an inherited ID.

5. If my organization's plugin list offers the Omni plugin, install it through Claude Settings > Connectors/plugins. If it is not listed, continue with Microsoft 365 and name the missing plugin to Tom.

6. Open {{url}}, sign in as {{email}}, and install the same PWA: desktop browser install button; iPhone Safari > Share > Add to Home Screen. Tell me setup is complete, list the two task names, and give me the link. My profile selects the tabs automatically.

Bonus is not part of your board. Skip it and do not mention it.
