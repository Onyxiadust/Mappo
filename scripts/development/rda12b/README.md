# RDA-12B residential preview

This standalone development preview includes the local elevation, parcel and decoration work through RDA-12B. The native qualification baseline, rollback and release remain separate. Build at the repository root with Git and Node 22.23.5 or 24.24.0.

```sh
node scripts/development/rda12b/build.mjs /tmp/residential.html
node scripts/development/rda12b/verify.mjs /tmp/residential.html
```

The build applies the cumulative REL-16E source patch to a temporary copy of the native graph, then runs the parcel and decoration stages in order. The patch retains literal whitespace and context. The application runs offline without any of these tools. Each subsequent stage checks the expected source before replacement. The catalog check runs when the bundle initializes.

The verification exercises generated placement on 180 rotated plots. It checks eligibility coverage for 24 newly enabled decorations, record validation, deterministic repeats, parcel and house boundaries, and path clearance. The dedicated hosted preview job also opens Generation Studio in Firefox and Chromium using the existing pinned browser packages. It does not replace native qualification.

In Generation Studio open Nature and set Decoration density. Placement depends on plot size, purpose, companions, distance to the shore and available clearance. Existing saved yard overrides remain authoritative. Unedited procedural layouts use the new rules when reopened.
