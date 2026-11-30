# Gaps & Drift register

**Fix links** in the left rail opens this screen. It starts with a queue:
one missing link at a time, what the scanner could not trace and why it
stopped.

- If an agent has a suggestion for the link, it is shown with how sure it
  is. **Accept** it, say **Not right**, or **Skip** to decide later. You
  never pick how sure a fact is; that comes from how it was found.
- With no suggestion, **Find a suggestion** opens the resolution step.
  Nothing is sent to a cloud AI until you see what would be sent and
  approve it.
- **Show evidence** opens the code the link was found in. **Show details**
  opens the full register described below.

The honest slice recovery could not confirm, in three lanes that never
conflate: **System gaps**, **Unsupported patterns**, and **No-evidence
questions**; drift findings have their own tab.

- At scale, gaps group into **cause classes** (stop reason × extractor),
  ranked with flow-blocking classes first. Expand a class for paged
  instances.
- **Escalate class locally** runs every instance as one durable job — one
  staged proposal per instance, accepted or rejected individually. Nothing
  joins the graph unaccepted. Cloud escalation stays per-instance because a
  consent grant binds to one exact payload.
