// Run before the offline editor. Observe genuine transfers and temporarily
// hold a complete first batch at the listener boundary across a map change.
(() => {
  const trace = window.workerTrace = {
    batches: [], opened: 0, revoked: 0, terminated: 0, held: 0, wheel: [],
    stale: 0, accepted: 0, errors: [], warms: 0, denied: 0
  };
  const urls = new Set(), pending = [], old = new WeakSet(), fresh = new WeakSet();
  let hold = true, idle, active, previous;
  const ensure = (ok, msg) => { if (!ok) throw Error(msg) };
  const revoke = URL.revokeObjectURL;
  URL.revokeObjectURL = function(url) {
    if (urls.delete(url)) trace.revoked++;
    return revoke.call(this, url);
  };
  const store = Map.prototype.set;
  Map.prototype.set = function(key, value) {
    if (old.has(value)) trace.stale++;
    if (fresh.has(value)) trace.accepted++;
    return store.call(this, key, value);
  };
  const timer = window.setTimeout;
  window.setTimeout = function(fn, delay, ...args) {
    const ticket = timer.call(window, fn, delay, ...args);
    if (delay === 30000 && String(fn).includes('stop(false)')) {
      trace.warms++;
      idle = () => { clearTimeout(ticket); fn(); };
    }
    return ticket;
  };
  new MutationObserver(entries => {
    for (const e of entries) for (const node of e.addedNodes) {
      if (node.classList?.contains('nw-camera-layer')) trace.errors.push('Unexpected camera layer');
    }
  }).observe(document, {childList:true, subtree:true});

  addEventListener('wheel', e => {
    if (e.target.id === 'nw-map' && e.isTrusted) trace.wheel.push(e.deltaY);
  }, {capture:true, passive:true});
  const Native = window.Worker;
  window.Worker = class extends Native {
    constructor(url, options) {
      if (options?.name !== 'Mappo Ground') {
        super(url, options);
        return;
      }
      ensure(url.startsWith('blob:'), 'Expected embedded ground worker');
      urls.add(url);
      if (window.denyGround) {
        trace.denied++;
        throw new DOMException('Worker blocked by test', 'SecurityError');
      }
      super(url, options);
      trace.opened++;
      active = this;
      this.addEventListener('error', e => { if (e.isTrusted) trace.errors.push(e.message); });
      this.addEventListener('message', event => {
        const {rows, remaining} = event.data;
        const batch = this.batch;
        ensure(event.isTrusted && batch, 'Missing live worker response');
        ensure(rows.length > 0 && rows.length <= 4, 'Packet length');
        for (const row of rows) {
          ensure(row.key === batch.keys[batch.returned++], 'Unexpected tile');
          ensure(row.rgb instanceof Uint8ClampedArray && row.rgb.length === 130*130*4 &&
                 row.rgb[3] > 0 && row.rgb.at(-1) > 0, 'Empty or malformed ground');
          ensure(row.marks instanceof Float64Array && !(row.marks.length % 4) &&
                 row.marks.every(Number.isFinite), 'Malformed marks');
          (hold ? old : fresh).add(row);
        }
        batch.packets.push(rows.length);
        ensure(remaining === batch.keys.length - batch.returned, 'Packet accounting');
        if (hold) {
          event.stopImmediatePropagation();
          pending.push([this,event]);
          if (!remaining) trace.held = batch.returned;
        }
      });
    }
    postMessage(data, ...args) {
      if (this !== active) return super.postMessage(data, ...args);
      const {packed,jobs} = data;
      if (packed) ensure(packed instanceof Float64Array && packed.length > 0 &&
                         !(packed.length % 7) && packed.every(Number.isFinite), 'Geometry');
      ensure(jobs.length > 0 && jobs.length <= 8, 'Job count');
      const keys = jobs.map(([key,x,y,size]) => {
        ensure(key === [size,x,y].join(':'), 'Job key');
        return key;
      });
      this.batch = {segments: packed?.length / 7 || 0, keys, packets: [], returned: 0};
      trace.batches.push(this.batch);
      super.postMessage(data, ...args);
      if (packed) ensure(!packed.byteLength, 'Geometry was not transferred');
      if (trace.opened === 2) queueMicrotask(() => {
        // The replacement port is busy. Replay a genuinely retired callback,
        // then deliver a synthetic worker failure before its own first row.
        previous[0].onmessage(previous[1]);
        trace.prevented = !this.dispatchEvent(new ErrorEvent('error', {cancelable:true}));
      });
    }
    terminate() {
      if (this === active) {
        trace.terminated++;
        active = null;
      }
      return super.terminate();
    }
  };
  window.groundQA = {
    release() {
      ensure(hold && trace.held, 'No complete stale batch');
      hold = false;
      previous = pending[0];
      for (const [worker,event] of pending.splice(0)) worker.onmessage(event);
    },
    expire() { idle(); }
  };
})();
