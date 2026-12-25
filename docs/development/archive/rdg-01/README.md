# RDG-01 development archive

The [active New World rulebook](../../../../AGENTS.md) is the starting point for development. This archive preserves the decisions that led to it. A dated approval records what the owner authorized at that time. It cannot authorize new work or a GitHub action.

## Original text

[agents-before-rdg-01.txt](agents-before-rdg-01.txt) is an exact copy of the root instructions immediately before RDG-01. Search it by campaign ID, date or phrase. The text extension keeps this snapshot separate from active repository instructions. Its original relative links are rooted at the repository top level. Use the [rendered original on GitHub](https://github.com/Onyxiadust/Mappo/blob/1d39e3d6ce1d4ce45d3f86c0210138a6bf03dd06/AGENTS.md) for navigation at that revision.

| Property | Value |
| --- | --- |
| Archived on | 25 December 2026 |
| Source | `1d39e3d6ce1d4ce45d3f86c0210138a6bf03dd06` |
| Size | 113,492 bytes across 964 lines |
| SHA-256 | `7cd0b2e486f701e2c213df751a4bf49251a8beb7065c8f29c333827ab1ecb7c8` |

To verify the snapshot in a checkout containing that commit, run this from the project root.

```sh
git show 1d39e3d6ce1d4ce45d3f86c0210138a6bf03dd06:AGENTS.md | cmp - docs/development/archive/rdg-01/agents-before-rdg-01.txt
```

## Find a decision

The ranges below refer to lines in the unchanged text file. Later decisions often appear above the earlier approvals they superseded.

| Lines | Topics |
| --- | --- |
| 1–60 | Direct source development, independent verification, RW-02 through RW-15, decoration tags, categories, local work and delivery |
| 61–132 | Settlement minimum, Royal Geography, Royal Reformation, generator limits and dedicated CI shards |
| 133–302 | Royal Geography milestones, accessories, Atlas scope, geography presets and replay |
| 303–386 | River towns, Royal Unification and Royal Topography |
| 387–522 | Royal Estates, Royal Realism, Royal Diversity, saved labels, stamps and portable presets |
| 523–538 | Qualification scheduling, Royal Elevation and Royal Ascendancy’s retirement of Dispatch |
| 539–614 | Royal Dispatch, Royal Reflex and Royal Velocity |
| 615–770 | Royal Canvas, Royal Stewardship and Royal Express |
| 771–881 | Earlier Canvas decisions, timing amendments, Palette concurrency and Engine F ownership |
| 882–964 | Native cutover, interpretation, approval boundaries, engineering and communication rules, legacy references, Royal Guard and coverage |

## Applying the record

| Earlier references | Where to look now |
| --- | --- |
| Published versions, old schema numbers, workspace layouts or distribution paths | [Current development and build instructions](../../../../README.md) and [package commands](../../../../package.json) |
| Lists of runner counts, retired jobs or old draft markers | [Native CI cadence](../../../contributing/development-rules.md#native-ci-cadence), [push routing](../../../../scripts/development/native-push-routing.mjs) and [native workflow](../../../../.github/workflows/native-successor.yml) |
| Time-limited GitHub permissions, implementation approvals and batch-specific exceptions | [Current permission boundaries](../../../../AGENTS.md#1-development-permissions) and [delivery rules](../../../../AGENTS.md#5-delivery-and-github-procedures) |
| The two D15 references | [Royal Diversity](../../../plans/0.4x/royal-diversity.md) covers persistence approval. The [constitutional register](../../../plans/0.4x/great-reconciliation.md) covers adaptive indexing. |
| Historical comparisons and the three local RCO-08 exceptions | [Preview guide](../../../../tests/rco08/README.md), [timing procedure](../../../../tests/rco08/performance.md) and [exact checkpoint](../../checkpoints/royal-consolidation-08-v1.json) |

Keep this snapshot unchanged. Record subsequent decisions in dated [reports](../../reports/) or [checkpoints](../../checkpoints/). Update the relevant section of the root rulebook for changes to standing policy. Retain the original references and scope when a decision supersedes an earlier one.
