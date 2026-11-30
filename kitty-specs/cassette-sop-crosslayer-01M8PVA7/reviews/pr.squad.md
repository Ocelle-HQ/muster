# Integrated SOP and crosslayer replay review

Three independent lenses reviewed commit `d29500a` against `9dc65d5`.

- Correctness verified the actual SOP subject and judge calls, the separate crosslayer populations, indexed count precedence and affected-case stale handling. All 16 targeted tests passed.
- Boundary independently ran the 16 cassette controls, including untouched record-to-replay with both service hostname forms, valid IPv6 and numeric ports, refusal before dispatch of invalid hostname metadata, and secondary checks on privacy and protected publication.
- The API lens ran the real generator and packed CLI. Fixture trees agree, native fixed-clock bytes repeat, four privacy modes work, and stale and conflicting counts produce exits 1 and 2. Actual legacy stream and report bytes were verified after correcting the scratch schema setup.

Spec Kitty classified WP01's two rejected transitions back to planned as forced rollbacks. Both rejection artifacts remain archived. The third independent review approved the corrected revision without a forced approval, and these integrated reviews independently rechecked that exact behavior. The full frozen coverage run passed 2,582 tests with three existing skips.

R2 and R3 found no remaining blocker. Fresh Ocelle Land and hosted checks apply to the pull request.
