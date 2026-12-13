# RS-14D | Editing an access-required building

Owner approval on f856a8d5 after RE-16. [Candidate identity](../metrics/royal-stewardship-rs14d-candidate.json). Draft PR #165, full Scout. No changes to qualification policy, deadlines, work limits, UI, file formats or API. No Grand, release or final RS-14 acceptance.

## Reproduction and repair

Open the illustrated 2,048-building city after adding the fifth lake. Select building 72, choose access-only movement and translate by (0, 1) metres. Before this change the production host exhausted all 2,000,000 Review units inside route obstruction validation. Direct and coordinated movement already worked. The same host replay now spends 1,667,617 units in Review and 3,656,773 of 4,000,000 in Apply. The other modes retain their previous work charges on this case. Work units measure bounded operations, not elapsed time.

- The qualified editor uses the existing spatial index for access candidate discovery and the existing scoped validation and serialization paths for this building move. Apply still checks the result independently. The index cannot authorize an edit.
- After Open, key order could make an unchanged road attachment appear in the consent list. Retain the original relation when road, station kind, distance and side match. Changing the station still requires consent. The verifier independently checks the new relation.
- A CPU profile of repeated direct moves showed address parsing and freezing among the recurring costs. Internal allocation membership now validates the same address without creating a frozen public result. The scoped traversal checks frozen state directly instead of retaining another set of visited objects. Descriptor checks and work charges remain.

## Evidence and limits

A separate exhaustive diagnostic on the four-lake fixture compared all eight ordered plans in each direction with indexed discovery. Both lists matched exactly. Forward discovery used 16,058,437 versus 179,473 units and reverse used 16,275,174 versus 180,707. Only the diagnostic counter allowed the exhaustive scan to finish. Reversing restored the original project hash.

The new native-world-access test checks ranked plans, genuine and redundant rebinds, forged station distance, incomplete consent, stale review and history. The RS-10A browser replay now includes access-only alongside direct and coordinated movement. Exercise both browser origins, live edit, same and other browser Open, reverse movement and history. Keep focused RS-08 timing samples separate from the three-session final assessment. This fix by itself establishes no desktop latency guarantee.

Watch for missing spatial candidates, extra consent, stale proofs and unexpected structural acceptance. On regression preserve the failing archive and revert this batch with its manifest, tests and candidate bindings together. The previous qualified artifact still has the access-only refusal.
