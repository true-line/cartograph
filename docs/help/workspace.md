# Workspace

**Home** in the left rail. It tells you where things stand in one sentence
and offers one main action:

- With nothing mapped: **Connect a target**.
- With missing links: **Fix N missing links**.
- With agent suggestions waiting for a decision: **Review N agent
  suggestions**.
- With nothing waiting: **Export the documents**.

**Next up** lists the same path in order. A finished step is ticked.
Exporting is the last step and unlocks when the first two are done; you can
still export from Drafts earlier, with the missing links marked. The
suggestion count covers the suggestions loaded so far; if it has not loaded,
the step says so.

**Show details** opens the rest: the honest outcome (Full, Partial, or
Inferred recovery), what the current system contains (each repo with its
commit identity, derived from graph facts), provenance health, and the
generated artifact set with generation and authority badges. It starts open
when no system is loaded. Everything below is inside it.

- **System contents** lists every repo contributing facts; further ingests
  merge into the same system. Where an ingest of that repo at that commit is
  on record, its graph content hash follows in brackets: re-ingesting the
  same commit under the same registration shows the same hash. A local
  folder's hash is specific to this installation. **Clear system** removes
  all recovered facts; job history and settings survive.
- **New project…** starts over with a different repository without
  reinstalling. It sets the loaded system aside as a project: its recovered
  facts, registered sources, retained source, findings, investigations and
  chats, section drafts, reviews, decisions and job history. Settings,
  provider keys, run limits, the local model and installed adapters are
  shared by every project. Cartograph restarts with an empty project. It is
  unavailable while a job is queued or running.
- **Projects** lists every project, the loaded one first. **Switch** sets
  the loaded project aside and restarts with the chosen one loaded as you
  left it, with no re-ingest; it is unavailable while a job is queued or
  running. **Rename** gives a project a short name; without one it is named
  by its repos. **Delete** removes a parked project for good.
- **Triage gaps** and **Provenance & eval** jump to the register surfaces.
