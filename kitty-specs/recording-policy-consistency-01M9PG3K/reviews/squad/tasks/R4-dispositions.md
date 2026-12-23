# R4-dispositions — M44 post-tasks squad (recording-policy-consistency-01M9PG3K)

**Ordering note (deviation, recorded):** the R2 fixes were applied and committed (f78c073) before
the R3 refutation round ran. R3 (both refuters) returned 15/15 SURVIVES, 0 REFUTED, plus one new
finding N-1 (sev2). This round records dispositions for all 16 rows and applies N-1.

| Row | Label | Sev | Disposition | Where |
|---|---|---|---|---|
| R2-01 | FIX | sev4 | applied | f78c073 — tasks.md P1 label "gates WP01+WP03" + stop condition + WP01 dependency line |
| R2-02 | FIX | sev4 | applied | f78c073 — WP02 hard rule (NFR-003) + tasks.md byte-unchanged block |
| R2-03 | FIX | sev3 | applied | f78c073 — WP02 T003 flip shape pinned per plan IC-05; "(keyless record now succeeds)" dropped |
| R2-04 | FIX | sev3 | applied | f78c073 — warning test fresh-target/separate-it-block (3 sites) + WP03 T011 threading note |
| R2-05 | FIX | sev3 | applied | f78c073 — region row extended to `:93-94`, split per R2-01 pattern (ledger option (i)) |
| R2-06 | FIX | sev3 | applied | f78c073 — tasks.md P1 reword. Residual: plan.md:143 keeps pre-R2 wording (label-level; plan is the frozen artifact; ledger scoped R2-06 to tasks side) |
| R2-07 | FIX | sev3 | applied | f78c073 — BD-005 record-mode qualifier in WP03 pre-flight + tasks.md T010 |
| R2-08 | FIX | sev3 | applied | f78c073 — issue-matrix.md created (#212 in-mission + 8 sibling rows) |
| R2-09 | FIX | sev3 | applied | f78c073 — WP03 Read-first IC-02 + replace-duplicates hard rule |
| R2-10 | FIX | sev3 | applied | f78c073 — add-a-case shape in WP03 T008 + new-tests bullet |
| R2-11 | FIX | sev2 | applied | f78c073 — M43 #211 adjacency sentence in WP03 F-04 bullet |
| R2-12 | DECISION | sev2 | **operator (a)** — TD-001 | DM `01M9RVA5SCEW9KAHYJFAKPFM6F`; enforcement paragraph in tasks.md (f78c073) |
| R2-13 | FIX | sev2 | applied | f78c073 — pre-WP02 drift notes in region table + WP03 hard rules |
| R2-14 | FIX | sev2 | applied | f78c073 — force-push go-ahead gate + scoped Operator-steps line |
| R2-15 | FIX | sev1 | applied | f78c073 — tasks.md:17 churn-share reword |
| N-1 | FIX | sev2 | **applied this round** | tasks.md region-table WP02 crosslayer row extended to cover the keyless-warning it block wherever placed (content-keyed) — erratum E-1 |

## Errata

- **E-1** — tasks.md region table, WP02 `crosslayer.test.ts` row: the File cell now covers the
  keyless-warning it block wherever placed (content-keyed per the drift note), resolving the
  tension between the sanctioned "separate `it` block" option (R2-04) and the reject-outside-region
  rule (R2-12) found at R3 (N-1).

## Residuals carried (nothing above sev3)

- plan.md:143 probe wording (label-level; plan frozen).
- Commit 8aed416 subject says handle `…01M9PG3J`, directory is `…01M9PG3K` — history-fold wart.
- issue-matrix.md lacks a trailing newline (cosmetic).
- "R2-01 pattern" cross-reference in WP03 reuses the plan-round ledger's pattern name (pre-existing ledger wording, applied faithfully).