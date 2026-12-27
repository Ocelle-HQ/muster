# Unsigned report statement specification review

Reviewed against live #148 and its owner decision on the permanent URI, with product base 5eed91571eb553159a798150b1a7cba06756bc88. The statement binds the original report bytes, keeps all five outcome counters, and reads only explicitly supplied artifact digests. A valid report describing failure can produce a valid unsigned statement.

R6 PASS. The contract preserves unknown provenance and treats observed diversity across partially known suites as mixed.
