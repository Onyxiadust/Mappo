// Test context only. Keep original byte transfers and observe the real replies.
// Worker events for ready, stage progress or a stale generation are insufficient.
(() => {
  const placement = 'Mappo Placement';
  const ground = 'Mappo Ground';
  const studio = 'Mappo Generation Studio';
  const trace = window.workerTrace = {
    starts: [], omitted: [], errors: [], previews: 0, tiles: 0, terrain: 0, regional: 0,
  };
  window.Worker = class extends Worker {
    constructor(url, options) {
      const name = options?.name;
      if (window.workerTest.omitPlacement && name === placement) {
        trace.omitted.push(name);
        throw new DOMException('Worker unavailable in the isolated fixture', 'NotSupportedError');
      }
      super(url, options);
      trace.starts.push({name, blob: String(url).startsWith('blob:')});
      this.label = name;
      this.outstanding = new Map();
      this.addEventListener('error', () => trace.errors.push(name + ' threw'));
      this.addEventListener('messageerror', () => trace.errors.push(name + ' message error'));
      this.addEventListener('message', ({data}) => {
        if (name === placement) {
          const pending = this.outstanding.get(data.generation);
          this.outstanding.delete(data.generation);
          if (pending === 'document' && data.ready) this.loaded = true;
          if (this.loaded && pending && data.key === pending && data.preview?.id && !data.error)
            trace.previews++;
        }
        if (name === ground) {
          for (const row of data.rows ?? []) {
            if (this.outstanding.delete(row.key) && row.rgb?.byteLength === 130 * 130 * 4 &&
                row.marks instanceof Float64Array && row.rgb.some(value => value > 0)) trace.tiles++;
            else trace.errors.push('Invalid or unrequested terrain tile');
          }
        }
        if (name === studio && !data.stage && !data.ready) {
          const kind = this.outstanding.get(data.id);
          this.outstanding.delete(data.id);
          if (data.error) trace.errors.push('Studio generation error');
          if (data.result?.bytes?.length && data.result?.plan) {
            if (kind === 'terrain') trace.terrain++;
            if (kind === 'regional') trace.regional++;
          }
        }
      });
    }
    postMessage(data, ...args) {
      if (this.label === placement)
        this.outstanding.set(data.generation, data.document ? 'document' : data.key);
      if (this.label === ground)
        for (const [key] of data.jobs) this.outstanding.set(key, true);
      if (this.label === studio && data.request.recipe?.seed === window.workerTest.landSeed)
        this.outstanding.set(data.id, data.request.kind);
      return super.postMessage(data, ...args);
    }
  };
})();
