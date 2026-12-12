# Refactor specification index

Use one row per proposed refactor. Link the ID to its specification and
summarize the behavior or responsibility that needs to change. Read the
[authoring guide](README.md) before adding the first entry.

| ID and specification | Purpose | Finding references | Status | Review and accepted revision | Implementation and verification |
|---|---|---|---|---|---|
| [RF-001-mongodb](RF-001-mongodb.md) | MongoDB driver and runtime support | GHSA-c5cf-gf4q-92vj, GHSA-qmhq-mh7j-xr7c | In progress | Owner accepted [9a9661f2](https://github.com/zazzcode/vulnerable-node-fixed/pull/9) at `9a9661f24681d0a07d913350f2119466fc9a0959` | [Implementation draft](https://github.com/zazzcode/vulnerable-node-fixed/pulls?q=is%3Apr+head%3Aremediation-mongodb-minimum). Both scopes and metadata tests passed. Verify deployment runtimes, full app and staging. |

Use **Proposed**, **Accepted**, **In progress**, **Verified**, **Deferred**
or **Superseded**. For deferred work, record the owner and retry condition
in the specification. Link a replacement when a design is superseded.
Keep the accepted revision pinned even as implementation progresses.
