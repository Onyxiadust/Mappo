# Royal Dispatch | Batch I, RD-05 through RD-08

The opt-in editor adds a read-only building report. Open a plain city and choose Try worker. The helper count excludes the authoritative worker. Compute footprint area and total boundary length, including holes, or sample mean width across directions in local coordinates. These are map statistics. No building placement, collision search, validation or transaction authority moves to the helpers.

- RD-05 creates a lazy pool of 1, 2, 4 or 8 persistent helpers. Idle threads expire after 30 seconds. Changing count, leaving worker mode or recovering closes the pool.
- RD-06 dispatches independent blocks with three priority levels, FIFO ties and periodic service of older work. Cancel obsolete reports on edit requests. Reject mismatched job, block or revision replies. Retry on surviving helpers, falling back to one block per event-loop turn if none remain.
- RD-07 packs local rings into a numeric buffer with building boundaries. Transfer disposable slices. Keep the source for retry and merge partial sums in original block order.
- RD-08 reserves CPU headroom in Auto and caps active helpers by estimated memory and workload. Manual counts can oversubscribe the CPU. The explicit queue and packed-buffer ceilings cover report data, not whole browser memory. Hardware hints can be missing. No changes to portable saves or history.

## Benchmark checkpoint

Use ordinary Ubuntu runners only. Four rotated same-runner comparisons per browser cover 1/2/4/8 helpers, clone versus transfer and three report workloads. Force laboratory counts with a fixed memory allowance, record the actual CPU and quota, and keep the production governor separate. Compare every result with ordered serial measurements. Measure startup and warmed calls separately. Sample browser-tree proportional memory before, during and after each width. These are snapshots, not heap or peak guarantees.

Additional jobs test priority order, cancellation, pressure limits, stale replies, unavailable workers, timeout, fallback and a polygon with a hole. Pair the full editor with pinned RD-04I. Interrupt an active report with a move, then check Apply, history, exported state, Undo, Redo, restart and return to standard. This is the checkpoint before considering parallel editing workloads.
