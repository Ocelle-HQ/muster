# Work packages

| WP | Scope | Depends on |
|---|---|---|
| [WP01](tasks/WP01-package-exports.md) | Public package exports and sealed-consumer proof | none |
| [WP02](tasks/WP02-local-image.md) | Pinned local image and offline smoke | WP01 |
| [WP03](tasks/WP03-release-handoff.md) | Verified GHCR handoff, retry and usage | WP02 |

Offline hermetic evidence is required before handback. Use pinned Node 22 and shared heavy test lock for existing repository gates. No public publish, credentials or registry mutation during delivery.

## WP01 — Install supported public report exports

Dependencies: none. [Work package](tasks/WP01-package-exports.md)

- [x] T001 Complete the work defined in the linked prompt.
- [x] T002 Complete the work defined in the linked prompt.
- [x] T003 Complete the work defined in the linked prompt.

## WP02 — Build and smoke the pinned offline image

Dependencies: WP01. [Work package](tasks/WP02-local-image.md)

- [x] T005 Complete the work defined in the linked prompt.
- [x] T006 Complete the work defined in the linked prompt.
- [x] T007 Complete the work defined in the linked prompt.

## WP03 — Gate the versioned GHCR release

Dependencies: WP02. [Work package](tasks/WP03-release-handoff.md)

- [ ] T009 Complete the work defined in the linked prompt.
- [ ] T010 Complete the work defined in the linked prompt.
- [ ] T011 Complete the work defined in the linked prompt.
- [ ] T012 Complete the work defined in the linked prompt.
