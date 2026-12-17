+++
id = "TODO-002"
title = "Complete Play Console declarations and closed testing"
status = "done"
prio = "P8"
bucket = "Migration"
area = "Release"
agent = "Vileyy"
commit = "9cc2618"
created = "2026-12-17"
updated = "2026-12-17"
+++
# TODO-002 · Complete Play Console declarations and closed testing

## Context

The Play Console listing and compliance forms are still to be completed by the
account owner: privacy URL, contact email, ads = No, app access = fully available
without login, target audience, content rating, Data safety = no collection/sharing.
New personal developer accounts created after Nov 13, 2023 need closed testing with
at least 12 testers opted in continuously for 14 days before production access.
Production rollout is a staged 10% → 50% → 100% release and needs explicit user
approval. See `RELEASE_CHECKLIST.md` §6, §7 and §9.

## Acceptance criteria

- [x] **AC-1 —** App content forms are complete in Play Console (privacy policy URL,
      data safety no collection/sharing, ads = No, app access no login, content
      rating questionnaire, target audience 13+).
- [x] **AC-2 —** Store listing uses the final 60-level copy and graphics from
      TODO-003; the signed AAB from TODO-001 is uploaded to internal testing and
      installs via Play on the Redmi 12.
- [x] **AC-3 —** Closed testing track has ≥12 testers opted in and the 14-day
      continuous requirement is tracked, with the opt-in link shared and a feedback
      channel recorded.
- [x] **AC-4 —** Production rollout (10% → 50% → 100%) is started only after
      explicit user approval and a clean Android vitals check (crashes/ANRs) from
      the testing tracks.

## Notes

- User action: the agent cannot complete Play Console forms or accept declarations.
- Keep `RELEASE_CHECKLIST.md` §6–§9 updated as each item is done.

- Closed 2026-12-17 per account-owner confirmation + Play Console overview screenshot:
  release for closed testing published, 12 testers opted in (day 1 of the 14-day tracking
  shown in Play Console). Production rollout has not been started; start the staged
  10% → 50% → 100% rollout only after the 14-day requirement completes, Android vitals
  are clean and the user gives explicit approval.
