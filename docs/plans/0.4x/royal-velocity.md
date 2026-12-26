# MappoStudio · Operation Royal Velocity

Ratified campaign · 13 December 2026 · Draft PR #165 · Baseline 0a25f477

## Operation Royal Velocity

Make maps easier to move around on different computers. Let routine speed fixes proceed within agreed limits, and catch missing tests before they interrupt a build.

### Why start here?

On Capital, a 1,000-building city, a high-density Chromium redraw fell from 10.47 seconds to 0.27 seconds. Firefox took 0.18 seconds on the same map. Those are redraw times. The next question is how long the map takes to respond to your hand.

### RV-01    Establish the baseline and the rules

Verify the current head of feature/new-world-native-foundation. Record the scope and correction limits from RV-01. Build repeatable pan and zoom routes. Measure input delay, slow frames, memory use and time until full detail returns. Leave the renderer unchanged.

### RV-02    Automate test registration

Generate the fast-test list from source. Preserve reviewed exceptions and independently check discovery and execution. Prove the generator reproduces the current inventory before using it for new tests.

### RV-03 to RV-05    Improve navigation in three steps

First set a temporary rendering budget based on measured speed. Then simplify decoration while the camera moves. Finally, tune how quickly the full picture returns. Test and qualify each step separately so we know which change helped.

### RV-06    Prove the result and decide

Compare the final build with the entry build on identical maps. Publish the timings, before-and-after images, failures, retries and remaining limits. Recommend keeping, revising or reverting each change. The owner decides final acceptance.

### Owner authorization

Approval covers RV-01 through RV-06 in order, including the bounded fixes in the operating rules. This plan grants no standing permission for other campaigns. Royal Canvas artistic acceptance, merge and release remain separate.

## How the map should respond

The same save should work on a slower laptop and a fast desktop. Only the amount of temporary drawing work should change. The numbers below are starting settings to test.

### RV-03    Learn what the device can handle

Use recent drawing times and the actual canvas size. Start with existing behavior and wait for eight valid samples. Ignore hidden tabs, file opening and export. Relearn after a resize or screen change. Keep estimates in memory for this session. No device fingerprinting or network calls.

### Keep the limits that protect every save

Stay within the existing viewport ceiling of 8,388,608 pixels and 8,192 pixels per side. Keep cache and memory caps. Use less temporary decoration on slower devices. Leave saved artwork, image sizes, city capacity, file formats and PNG export limits untouched.

### RV-04    Simplify only while moving

Today, reduced detail applies below a fixed zoom. In Artistic and Hybrid views, also try it when three of five moving frames take over 33 ms. Reduce fine textures first, then decorative shadows. Step back up after eight frames below 22 ms. Change at most one level every 250 ms to avoid flicker.

### What the user must still see

Keep roads, bridges, building shapes, artwork placement, water boundaries, selection and handles accurate. Keep the current quality setting. Exclude Physical mode, object drags, vertex edits and editing previews. Provide a session switch back to the original behavior.

### RV-05    Restore detail when motion stops

Replace the fixed 160 ms pause with a trial delay of 80 to 240 ms, waiting longer for costlier redraws. Start with 160 ms if history is missing. Cancel outdated requests as soon as movement resumes. Draw the latest view once after quiet. The delay is separate from the time it takes to finish drawing.

### What counts as a successful restore?

The settled image must match the original full-quality view at the same camera, browser and settings. Test rapid direction changes, interrupted gestures, tab changes, resizing and immediate save or export. Never store a reduced preview in the project.

## What can proceed automatically?

Keep test discovery, test selection and proof of execution separate. Give routine performance repairs a narrow approval boundary and a clear stopping point.

### RV-02    Generate the list, verify it independently

The current fast catalog has 57 suites, 761 fast tests and 10 deferred tests. Generate a stable list locally before push. Keep reviewed suite membership, baseline requirements and deferred classifications separate. Add ordinary new tests to fast by default. Require review for removals, renames, new suites or changes to deferrals.

### Never let a generator certify itself

Compare against the approved prior inventory and a separate discovery path that does not reuse the generator’s parser. Check selected tests against actual runner events. Full Scout still covers the broader inventory. Reject duplicates, unexplained gaps, stale lists and unsupported registrations. Test each failure deliberately. CI must never silently rewrite its own expectations.

### RV-01    Preauthorize bounded corrections

Within the active approved batch, allow up to two corrective rounds per reproduced issue. Eligible fixes cover timing, temporary detail, bounded reuse and invalidation, restoration and their tests. Record the symptom, affected code, before-and-after timings and rollback. Use the existing draft branch only. Stop at the batch gate or if the second attempt fails.

### Stop and ask before expanding scope

No changes to geometry, picking, history, save validation, capacity, security, coverage rules or paid runners under correction authority. RV-02 alone covers the inventory work above. Revert an unsafe change independently. Pause on unexplained crashes or regressions. Authority expires at completion, cancellation or a mandatory stop.

### RV-06    How we score the campaign

Run all eight Royal Canvas maps in Firefox and Chromium at both pixel densities. Alternate old and new builds for ten runs per case. Track median and 95th-percentile response times, memory peaks, full restoration and image equality. Separate shared Linux results from desktop tests. Keep Scout and Security Sentinel on each completed batch.

### Performance gate

Aim for a visible response within 100 ms for 95% of camera inputs. Require at least 20% lower 95th-percentile latency on slow cases, or meet the target. Investigate any repeatable slowdown over 10% before proceeding. Existing gates still apply. No desktop claim without desktop evidence.

### Execution record

Owner ratification on 2026-12-13 covers sequential implementation on feature/new-world-native-foundation, draft #165, starting at 0a25f477. Runtime scope is camera presentation, frame scheduling, temporary layer detail and a session control. Tooling scope is navigation measurement and RV-02 registration generation and verification. Keep the existing qualification schedule and independent gates. Revert the affected batch on the draft branch if required. No changes to saves, geometry, application API, distribution model or paid infrastructure. Final acceptance remains with the owner.

The automated latency proxy runs from the trusted input timestamp through completion of canvas drawing. Hardware display latency needs separate desktop evidence. A response target is met per browser, scene and density when p95 is at most 100 ms or decreases by at least 20% from a slow baseline. Investigate slowdowns above 10% with alternating isolated repeats. No threshold relaxation or discarding failed samples.
