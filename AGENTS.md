# MappoStudio development rules

Use this guide for New World development in `Onyxiadust/Mappo`. The editor is at `0.4.0-dev` and uses **Schema 12**. See [the current preview instructions](README.md) for the playable build and its feature guides.

## 1. Development permissions

**Work locally by default.** The owner’s current, explicit request defines the task within applicable safety and permission limits. Batch approval covers implementation, tests, documentation and corrections within the approved scope. Obtain approval for any additional batches. See [Delivery and GitHub procedures](#5-delivery-and-github-procedures) before writing to GitHub.

| Request | Authorized work |
| --- | --- |
| Explain, diagnose, audit, plan or draft | Inspect and report. Leave files, branches, issues, pull requests and releases unchanged unless the owner requests a change. |
| Propose a new feature or material workflow change | Explain the outcome, approach, trade-offs, risks and acceptance criteria. Wait for approval before implementation. |
| Implement an approved change | Work within the agreed scope and stop conditions. Preserve unrelated work. Raise new scope, destructive choices and changes to established protections separately. |

**Choose the applicable rule.** Use this file as the active entry point. The [development and communication catalog](docs/contributing/development-rules.md) records the owner’s selections. Apply ON preferences in their relevant scope. OFF removes a standing requirement and grants no permission to delete existing support, tests or evidence. New World decisions supersede legacy instructions about build paths, versions, workspaces, branches and CI. Check the current code and workflows before making claims.

Consult the applicable feature contract for detailed requirements. The [development archive](docs/development/archive/rdg-01/README.md) preserves previous decisions, exceptions and campaign history. When instructions conflict, use the latest applicable owner decision and clarify unresolved conflicts before acting. A past approval, a checkpoint or a green run grants no new authority. Keep future milestone narratives in development reports and checkpoints. Update this guide when a standing decision changes.

**Raise restrictions early.** If a rule materially limits speed, cost, architecture or capability, flag it before investing in a workaround. Explain its purpose, measured impact or uncertainty, safer options and your recommendation. Obtain explicit approval before changing a restriction, protected historical regression expectation or safeguard. Continue independent work within scope.

Follow the [work-cycle policy](docs/contributing/dev-opt-work-cycle.md) for risk, rollback and checkpoints. Group compatible work when failures can be isolated. Before resuming a paused milestone, find its [checkpoint](docs/development/checkpoints/) and independently verify the branch, PR, exact revision, CI evidence and artifact identity against GitHub. Reconstruct stale or incomplete evidence from current sources.

## 2. Source architecture and build integrity

**Develop in the owning source module. Never add a build stage.** Find the implementation in `src/native/` or `src/consolidation/`. Reuse existing behavior and validators. Connect a new responsibility through the domain’s imports and module profile. Keep one implementation of each behavior and keep product logic out of build scripts.

Engine F in `src/native/engine/` is the sole maintained engine for accepted changes. Keep Royal Dispatch retired. Do not activate worker writes, hybrid routing or Dispatch push markers. Rendering workers can compute derived views. Keep research isolated until activation is separately approved.

Ship a dependency-free, offline HTML file with one inline script. The compiler assembles declared source directly. Never implement behavior by editing generated HTML or JavaScript, injecting overrides, applying patches at build time, chaining builders or consuming an earlier build. Keep the 52 historical stages frozen for [reproduction and regression testing](scripts/development/rrs/README.md).

| Purpose | Commands from the project root |
| --- | --- |
| Current playable editor | `npm run build:preview` and `npm run verify:preview` |
| Fresh buildable source export | `npm run pack:preview -- NEW_DIRECTORY` |
| Isolated Rust trial | `npm run verify:trial -- --build` and [the ROX tests](ROX-LOCAL.md) |
| Separate native build | `npm run build` and `npm run verify` |
| Historical reproduction only | `npm run build:history` and `npm run verify:history` |

The `build:rrs` and `verify:rrs` aliases target the current preview. Follow the [preview guide](tests/rco08/README.md) and [current editor checks](tests/rw15/README.md) for the toolchain, filenames and evidence.

**Verify every delivered build**, including prototypes, demonstrations, local previews, intermediate versions, hotfixes, unchanged rebuilds and releases.

1. Check the project instructions, checkpoint, latest maintained revision and any newer approved local work. Preserve local changes ahead of GitHub. Reconcile discrepancies first. Never resume development from delivered HTML, a stale archive or a temporary workspace.
2. Identify changed modules. Update profiles, dependency declarations, assets, workers, tests and build instructions together. Test that removing required inputs stops the build. Exclude private scripts, cached outputs, previous HTML, Python transformations, Git replay and historical builders from compiler inputs. Only the outer verifier may check the protected pre-F rollback hash.
3. Build in a clean output directory. Run the matching verifier and relevant regression tests on the exact candidate. Keep the [preview and qualification guide](tests/rco08/README.md) current. Export to a fresh directory, rebuild independently there and compare the HTML and receipt byte for byte. For source handoffs, also rebuild from the extracted package and follow the guide’s comparison procedure.
4. Compare the delivered file’s SHA-256 after copying or packaging with the verified output. Repeat affected checks after changes. Save a recoverable source checkpoint, revision and local changes or manifest, commands, filename, byte count, digest and actual results.
5. **Block delivery** if source or dependencies are missing, a required check fails or is skipped, an output is stale or a mismatch is unexplained. Fix and reverify. Never substitute an older build, accept a browser launch as proof or weaken a check or reference hash to obtain a pass.

## 3. Data integrity and engine safety

**Preserve one authoritative 2D world.** Derive previews and future 3D views from it. Drafts, drag gestures, Cancel and Reset must leave accepted state intact. Independently revalidate the revision, permissions, identity, geometry, dependencies and project invariants before Apply. Commit atomically with appropriately scoped Undo and Redo. Failure must leave the world unchanged.

Protect IDs, authored names, custom metadata, buildings, footprints, parcels, frontage, access, bridges, shorelines, protected roads and dependent infrastructure. Limit adaptation to affected generated content where safe. Identify blockers and affected records. Require explicit, reviewed consent before destructive replacement or regeneration of custom work.

**Keep saves safe.** Preserve supported Schema 12 documents, compatible unknown fields, portable backups and latest/previous recovery. Reject malformed or unsupported imports safely without executing file content or replacing the open project. Do not migrate Schema 11 or earlier saves during New World development. Preserve shipped historical migrations and fixtures in their own scope.

Obtain explicit owner approval before persistence or data-contract changes. Specify validation, compatibility, backup and failure behavior. Identify the governing document when referring to numbered decisions. [Royal Diversity D15](docs/plans/0.4x/royal-diversity.md) governs persistence approval. [Constitution D15](docs/plans/0.4x/great-reconciliation.md) concerns adaptive indexing.

**Generate editable worlds.** Keep seeded generation repeatable for a given version and options. Preserve supported preset replay, independent rerolls, locks and pinned geometry. Plan geography before settlements in the integrated World generator. Respect actual geography, physical clearance and native constraints. Avoid arbitrary caps. Distinguish defaults and sampling from hard limits, document necessary bounds and explain shortfalls.

When buildings are enabled, every generated settlement must own at least one functional building, even at zero density. Count actual ownership through districts. Exclude decorative wings and unrelated rural buildings. Reject a populated world that cannot meet this minimum and protect the last building during edits. Export unbuilt planning sites as regions. Maintain functional public access for principal buildings. Decorative accessory buildings need no driveway. Preserve editable adjoining woods and protected player work.

**Keep decorations consistent.** Give each item an explicit [catalog entry](src/consolidation/decorations/catalog/tags.js), semantic tags, physical placement rule and applicable companion relationships. Include manual-only items. Declare the generation mode for automatic placement. Keep eligibility and prohibitions separate from inherited preferences.

Assign each item one primary category in the twelve-category [Add menu](src/consolidation/landscape/catalog/menu.js). Use themes and collections for search. Add categories only for distinct uses that are hard to find. Update the test inventory, validate the complete menu in the final standalone and check editability, rotated footprints, access clearance and save/reopen behavior.

## 4. Testing and qualification

Start with the [focused testing guide](docs/development/reports/royal-express-re05.md). Identify what could break and reproduce the reported failure when possible. Include relevant negative cases, large fixtures and dependent journeys. Use small representative local samples for geography work. Keep extended censuses and heavy benchmarks in their approved scope. Verify documentation links, commands, claims, whitespace and diff scope for prose changes.

Test affected desktop, laptop and ultrawide interactions in **Chromium** using the offline `file://` build. For packaging changes, also exercise the [real Electron application](desktop/README.md) on Windows and Linux. Keep browser and desktop evidence separate. Cover mouse, trackpad, keyboard, focus and precise numeric controls where relevant. Preserve map context and avoid forced onboarding. Routine phone and tablet QA remains optional. Keep competitor names out of shipped builds.

Keep the following checks active. Use their guides for exact fixtures, versions and acceptance criteria.

| Area | What to verify |
| --- | --- |
| Vegetation | [Trees](tests/rw14/README.md) and [shrubs](tests/rw15/README.md) in generation, brush, existing maps, overlapping plants, edits, history and reopen. Check clearings, Studio parity and workers with and without rock scatter. |
| Artwork | [Ground and cliffs](tests/rw12/README.md) need scene-private caches, visible tile retention and correct shadow invalidation. Check [water](tests/rw13/README.md) pixels, overlaps, islands, falls, fractional scale, style changes and fallback transforms. |
| Camera | Check [first movement](tests/rw09/README.md), [redraw](tests/rw10/README.md) and [overview priority](tests/rw11/README.md). Include wide windows, High Pass, saved maps, warm pans, interruption, replacement, exact settled pixels, labels, picking, cache reuse and background resumption. |
| Display and loading | Keep [zoom coverage](tests/rw02/README.md), [river crossings](tests/rw03/README.md), [startup](tests/rw04/README.md), [layers](tests/rw05/README.md), [loaded contours](tests/rw06/README.md), [valleys](tests/rw07/README.md) and [decoration categories](tests/rw08/README.md) covered. |

**Use [RDG-03](tests/rdg03/README.md) for current editor responsiveness.** Compare the same user action in matched conditions on a quiet host, separately from profiling and concurrent qualification. Record increases under 5 ms and monitor 5 to under 20 ms without automatic reruns. Investigate 20 to under 50 ms only when repeatable and perceptible. Prioritize 50 through 100 ms and treat over 100 ms as significant. Confirm timing regressions in independent pairs. A freeze, crash or lost input blocks delivery immediately.

Use at least 10 actions per build for a median and 40 for p95. For continuous panning, zooming and animation, evaluate frame intervals against the target refresh period with at least 60 intervals per build. Never pool different browsers, actions, maps or cache states. Retain raw results, functional checks, memory and work limits, timeouts and CI requirements. The three approved [RCO-08 timing exceptions](tests/rco08/performance.md) apply only to the original local bytes and measurements. Preserve that historical verdict and its failures.

Apply the [Native Coverage Charter](docs/contributing/native-coverage-charter.md) before selecting tests or claiming completion. Use the smallest sufficient existing tier. Keep the current [native CI cadence](docs/contributing/development-rules.md#native-ci-cadence) and [routing rules](scripts/development/native-push-routing.mjs).

- **Development.** Run focused checks on the affected code, its consumers and the reported failure. Follow the build rules for any editor delivery.
- **Integration.** For an authorized ordinary push, use the [RDG-04 routes](tests/rdg04/README.md). Verify the standalone, dependencies, affected systems and Security Sentinel. Reviewed preview changes run the relevant direct suites in Chromium. Reject an unsupported browser before launch. Preserve earlier browser names only for reading old evidence and diagnostics, replaying frozen inputs and testing refusal. Use the full push range. Escalate sensitive, unclassified or uncertain scope to qualification.
- **Qualification.** Completed batches require `[native-batch]` and full native qualification. Saved data, archive compatibility, history, Undo/Redo and physical geometry changes also require full native qualification. Preserve historical and preview checks. Grand requires separate approval.
- Follow [RDG-05](tests/rdg05/README.md) for preview regression tests. Build frozen history once per required toolchain and run, then independently verify it before distribution. Check each job’s private copy against the producer, inputs and original hashes. Test current behavior directly. Keep old renderers available for investigation and preserve historical, compatibility and source-integrity controls.
- Related lightweight checks may share an existing runner when measured durations leave enough time within its deadline. Give expensive workloads dedicated shards. Preserve existing coverage, deadlines, assignments and replay. Measure actual hosted workloads before combining or retiring any existing jobs. Use standard GitHub Actions runners only. Compare the exact plan and timing roster against the last qualified batch before pushing. For CI configuration changes run the affected planner locally with the proposed revision, range and event. For inventory or weight changes regenerate the proposal and verify exact coverage.
- Verify every required job and the combined evidence for the same source, build, run and plan. For an authorized native retry, reuse only verified successes with identical inputs and environment. Check the latest execution of each job and retain the original failures and attempt numbers. A new plan invalidates earlier results. Give no credit for skipped, missing, duplicate or TODO work. Fast checks cannot establish full acceptance.
- Read [Royal Guard](docs/plans/0.4x/operation-royal-guard.md) before CI or retirement changes. Preserve independent review, security checks and protected repository settings. Report any unverified protection. Keep review-ready, main, activation and release gates separate.

## 5. Delivery and GitHub procedures

**GitHub submissions.** Local batch approval alone never permits a push. When the owner explicitly authorizes a submission, that authorization covers the initial push and **up to two directly related corrective pushes** without another approval. Honor any narrower instruction, including a single push or a request to stop. Use only `feature/new-world-native-foundation` for New World. Before each push, verify the repository, branch, expected head and open draft [PR #165](https://github.com/Onyxiadust/Mappo/pull/165). Preserve local work and keep main unchanged.

- Correct only a diagnosed failure or defect directly related to the approved submission. Group related fixes when practical. Verify each correction locally before pushing, retain the original failure evidence and recheck required CI on the new revision.
- Count each corrective push as one round across the entire submission. A new failure, commit or CI run cannot reset the count. Report the corrections and results. After two rounds, obtain fresh authorization before another push.
- The allowance ends when the submission is complete, withdrawn or reaches a mandatory stop. Unused rounds expire. Unrelated fixes, new features and changes requiring separate approval stay outside the allowance. PR edits and manual Actions triggers still require explicit authorization.

Before an authorized feature push covered by the [work-cycle policy](docs/contributing/dev-opt-work-cycle.md), follow [Operation Fireproof](docs/plans/0.4x/operation-fireproof.md). Check consumers, dependencies, contracts and acceptance criteria, review the diff again and keep first-pass failures. Prefer coherent commits. Verify hosted results against the submitted revision before claiming success. An `AGENTS.md` change itself triggers full native qualification on an authorized push.

**Editor delivery.** Include a verified, downloadable standalone HTML file with each completed playable editor patch, including fixes to behavior, performance or saved maps. For documentation, CI maintenance, diagnostics and other work that leaves the playable editor unchanged, report the outcome without rebuilding or attaching unchanged HTML solely for the update. For mixed work, the editor change determines delivery.

Honor explicit build requests and campaign-specific deliverables. Run all checks required by the affected work, including any necessary builds. Apply [source and build verification](#2-source-architecture-and-build-integrity) to every delivered build, including an unchanged editor requested by the owner. Identify byte-identical builds explicitly. If delivery is blocked, report the cause and remaining work.

Functional Royal Geography batches include a UX report and a Royal Atlas focused on the current batch. Explain the scene, chosen example, visual markers, changes and remaining gaps in plain language.

Keep the PR in draft until the separate native release gate is approved. Activation and release reviews require their own authorization, the applicable `[native-activation]` or `[native-release]` marker and complete qualification. Obtain separate explicit approval for the identified merge, tag, GitHub Release and Pages deployment. Verify exact post-merge CI before release. Keep publication manual and guarded. Withhold 0.4.0 until the entire New World roadmap is complete.

Never move or delete `archive/mappo-0.3.0` at its [pinned revision](https://github.com/Onyxiadust/Mappo/tree/66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9). Protect `archive/pre-3g-history`, the pre-F rollback, historical Engine E references, fixtures, tags and distributions. Follow the [retention policy](docs/maintenance/BUILD_RETENTION_POLICY.md). Retirement needs dependency and coverage review, a qualified successor, checks of external links, Pages and fixtures, a reversible plan and explicit item-specific approval. Never rewrite history.

## 6. Communication preferences

Adapt the response to the task. Answer short questions directly. Give useful progress, current blockers and realistic estimates when known. Explain technical details in plain language. Distinguish observations, assumptions, proposed changes and verified outcomes.

- **Plans** should state the problem, intended user outcome, meaningful choices, recommendation, complexity, risks, acceptance criteria and approval boundary.
- **Development updates** should lead with what the owner can see or do and short steps to try it. Summarize changes, relevant implementation details, actual checks, limitations and the next recommended action. For detached work, state that the playable editor is unchanged and provide a separate demonstration when practical.
- **Verification** should distinguish local from hosted, automated from hands-on and running from passed. Include relevant CI links and durations when available. Never invent results, approvals, screenshots or timings.
- **Merge and release reports** should give the actual status, relevant links, exact CI evidence, user impact, compatibility, known issues and outstanding publication gates.

Skip irrelevant sections. File inventories, screenshots, SHA lists, speculative roadmaps and per-PR changelogs are optional unless requested or needed for evidence.
