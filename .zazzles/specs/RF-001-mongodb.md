# RF-001 MongoDB driver and Node support

Proposed for owner review. No approval or delivery is implied.

The production driver at 6.22.0 retains GHSA-c5cf-gf4q-92vj and
GHSA-qmhq-mh7j-xr7c. The application supports Node 20 and later.
Both the minimum clearing 7.9.0 and current 7.10.0 require Node 20.19.0
or later. The container and hosted definitions select Node 22, which
does not establish what every deployment uses.

## Decision and scope

Ask the runtime owner to accept a floor of 20.19.0 or select a narrower
supported release line after checking every deployment. Compare the two
driver versions in clean trials, preserving the public route contract and
database contents. Review client setup and teardown in db/init.js and
routes/shop.js, selection of product_meta, normal reads, missing documents,
errors and retries. Keep the training fixtures, auth and data model unchanged.
A compatible backport would avoid narrowing support. Until one exists or
this design is accepted, carry the findings and the compatible 6.x update.

## Verification and rollback

Test both scopes on the chosen floor and Node 22 with a disposable database.
Require positive and absent metadata cases, unavailable database handling,
client cleanup, a deliberately failing assertion, matching result identities,
installation and peer checks, and fresh comparisons against both the parent
and original revision. Hold any unexpected route or persistence change.
Review the exact candidate in a disposable deployment, then stage rollout.
Restore the previous image, engine policy, manifest and lock together on a
regression. Reopen both findings and retain evidence of the failed trial.
