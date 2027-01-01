# MappoStudio asset provenance

The [review record](provenance.json) identifies the December 29, 2026 RST-16 build and its source revision. Keep this record with the source. It documents creation and verification. Commercial rights and authority to grant permissions still need publisher confirmation.

## Evidence for the five maps

[assets.json](assets.json) fingerprints the encoded editor payloads after Base64 decoding. The review record fingerprints the unpacked project JSON and original WebP bytes. Preserve both when reviewing changed samples.

| Example | Source | Review result |
| --- | --- | --- |
| High Pass | Saved project from December 22 | All 202,083 bytes matched. No generator replay claimed. |
| Willowmere | RL-15 set.cjs, city2, flat 345 | Draft replay, saved project and thumbnail matched. |
| Cairnwick | RL-15 gen.cjs, glass, hills 3693 | Draft replay, saved project and thumbnail matched. |
| Stonefall Crossing | RL-15 gen.cjs, rock, fjords 1886 | Draft replay, saved project and thumbnail matched. |
| Saltwind Bay | RL-15 set.cjs, haven3, plains 92199 | Draft replay, saved project and thumbnail matched. |

The archived RL-14 editor ran the Generation Studio worker with the recorded recipes based on `tests/rdensity01/world.json`. Draft comparison normalized generated identifiers, allocation namespaces and timestamps. RL-15 `assets.cjs` selected names, labels and camera views. Reapplying it to the original drafts reproduced the four saved projects byte for byte.

RL-15 `curate.cjs` captured each editor map in Chromium. A centered 1152 × 500 crop, resize to 690 pixels wide and WebP quality 86 reproduced all four thumbnails exactly. Use a vertical crop offset of −12 pixels for Saltwind Bay. The archived default `thumb.sh` omits this adjustment.

## Drawing and license boundaries

- The five projects credit MappoStudio for The Wild Kingdom. High Pass has **nine** solid recipes, including four older agricultural fills. Each gallery map has **five**. All have an empty resources array and blank license field. Preserve saved content. The blank field supplies no express license.
- Source inspection covered procedural terrain and road drawing under `src/consolidation/landscape/`, 20 decoration art modules, 159 catalog entries and inline controls. No external icon library or embedded font file was identified. The drawing fingerprint hashes sorted lines of filename, a space, SHA-256 of LF-normalized JavaScript and a newline for every decoration art module.
- Harbor Slate, Sunbaked Borough and Pine March mark their generated materials and roofs CC0-1.0. The creator diagnostic starter pack carries the same label. The nine reference examples have mixed metadata. Only three carry a top-level CC0 label, including two with placeholder creator names. Preserve each item's terms. These labels establish no general grant for other examples, application code, branding, maps or user imports.
- The AI-assisted folded-map icon uses vector geometry. Preserve `Artwork/mark.svg` from the source handoff, the reviewed ICO and the design history. The prior executable contained all ten icon sizes. The review found no evident stock or font input. Trademark clearance and exclusive rights remain outside this review.
- Source history includes countryside generation in `eb6d09b7`, creator materials in `86cda0cc`, themes in `a001cf0d`, consolidated art in `36518e1f`, gallery in `006f941d` and branding in `53701148`. Git author labels alone cannot establish ownership.

## Publisher evidence still required

Keep private agreements outside the customer package. Confirm the publishing entity's rights from contributors, identify any supplied references or commissioned assets and their permitted uses, and confirm authority for the specific CC0 releases. Record the AI assistance used for the icon and visible examples alongside the human creative decisions for the Steam survey. Review separate storefront images, trailers and music before using them.

For each unresolved entry in `externalPermissions`, retain the pending value until reviewed. A documented decision records `status` as `documented` with a private evidence reference in `evidenceReference`, the exact `scope`, `reviewer` and ISO `reviewDate`. A documented restriction still applies. Passing tests cannot authorize publication.

## Local verification

Run `node --test desktop/packaging/licensing/provenance.test.cjs` from the repository root. The default checks use only checked-in files. Set `MAPPO_RL15_ARCHIVE` to the retained RL-15 working directory and `MAPPO_ICON_SVG` to the retained SVG for two additional fingerprint checks. These checks use the archived inputs directly. They do not repeat the generation replay or require access to publisher agreements.
