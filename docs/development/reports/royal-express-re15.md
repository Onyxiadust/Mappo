# RE-15 | Prioritize long Scout sessions

The owner approved a scheduling trial after [RE-14](royal-express-re14.md) on 6a0551c5. The [RE-13](https://github.com/Onyxiadust/Mappo/actions/runs/49047180355) and [RE-14](https://github.com/Onyxiadust/Mappo/actions/runs/49048642410) results showed peaks of 62 and 63 active worker jobs. Browser jobs alone peaked at 60 in each run. The previous workflow allowed 76 concurrent browser jobs. These observations do not establish a platform cap.

## Trial

- Rank each browser lane by the longer observed job duration from [RE-13](../../../scripts/development/royal-express-re14.json) and [RE-14](../../../scripts/development/royal-express-re15.json). Both include runner setup and artifact upload. Break ties by lane name. Keep the original worker names for historical comparisons.
- Release the 36 highest-ranked lanes alongside 23 Node shards and the independent reference job. When that job succeeds, release the remaining 40 lanes even if other first-wave jobs are still running. This gives the six late RE-14 finishers priority. GitHub controls actual job starts.
- Both matrices share the same browser steps, standard runner class, pinned container and deadlines. Require both results, independent references and complete same-run evidence. Preserve the 105 Node files, 76 browser lanes and 2,200 coverage requirements. Grand retains four browser lanes and skips the second wave. Ordinary fast pushes retain their existing checks.

Compare first and last starts, first-wave overlap, time to the last worker, combined verification and total elapsed time against 457 seconds and 507 seconds. Include the initial queue. Target under seven minutes. Measure runner consumption separately. A second wave may delay a formerly fast job if its runtime increases. Revert the batch together to restore the RE-14 schedule.
