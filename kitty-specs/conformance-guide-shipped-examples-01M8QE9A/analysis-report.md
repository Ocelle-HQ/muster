---
schema_version: 1
artifact_type: spec-kitty.analysis-report
command: /spec-kitty.analyze
mission_slug: conformance-guide-shipped-examples-01M8QE9A
mission_id: 01M8QE9A0ZYN3179RFHB8JQQKB
generated_at: '2026-12-01T00:01:49.894546+00:00'
analyzer_agent: reviewer-renata
input_artifacts:
  spec.md:
    path: kitty-specs/conformance-guide-shipped-examples-01M8QE9A/spec.md
    sha256: 64971fdd66cb6e06f29aa26a0b172e379ec9c4b150b7ab2b735d3f7199fa8b7d
  plan.md:
    path: kitty-specs/conformance-guide-shipped-examples-01M8QE9A/plan.md
    sha256: 46be0d0628db48625b23e5f73e2418d6631a6ad67326ab19861939c0a852f65f
  tasks.md:
    path: kitty-specs/conformance-guide-shipped-examples-01M8QE9A/tasks.md
    sha256: 3781140cb09ecc26c125b5feb10662b8f1155623c57fcbe6c7146b07e851723d
  charter:
    path: .kittify/charter/charter.md
    sha256: c6b7d972b530b54b5ded0bbd9978f338780f75a22aa4c422ced5bb27d34710e2
verdict: ready
issue_counts:
  high: 0
  medium: 0
  critical: 0
  low: 0
  info: 0
findings: []
---

Independent review verified both shipped commands and manifests plus five M4 files at the pinned upstream tree. The two mirrors have exact owned scope and require verbatim offline proof. M6 and M8 remain open, so the PR records local correction and leaves #60 open.
