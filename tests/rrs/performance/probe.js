// Test-only instrumentation based on RV4-11B gesture.py and RV5-08 probe.js.
// This block runs in a temporary copy of the editor at the startup boundary.
{
  const now = () => performance.now();
  const pose = () => [camera.x, camera.y, camera.zoom];
  const card = el('nw-editor-card');
  const opened = () => card.dataset.mode === 'object' &&
    !doc.body.classList.contains('nw-inspector-hidden') ? selectedId : null;
  const state = () => ({
    pose: pose(), revision: host.view().revision, fault: !!diagnosticError,
    hover: hoverId, selected: selectedId, card: opened()
  });
  let motion = null, input = null;
  const originalRender = renderMap;
  const originalNative = nwRenderPresentation;
  nwRenderPresentation = function (...args) {
    if (motion) motion.native.push(now());
    return originalNative.apply(this, args);
  };
  renderMap = function (...args) {
    const start = now(), result = originalRender.apply(this, args);
    if (motion) motion.draws.push({start, end: now(), moving: !!args[0], pending: !!result, pose: pose()});
    return result;
  };
  for (const type of ['pointermove', 'wheel']) {
    canvas.addEventListener(type, e => {
      if (motion?.type === type && e.isTrusted && (type === 'wheel' || e.buttons === 4))
        motion.events.push({t: now(), dy: e.deltaY || 0});
    }, {capture:true, passive:true});
  }
  const originalHover = updateHover;
  updateHover = function (...args) {
    const t = now(), result = originalHover.apply(this, args);
    const event = input;
    if (event?.type === 'pointermove' && event.start != null && event.work == null) {
      event.work = now() - t;
      requestAnimationFrame(() => {event.done = now() - event.start;});
    }
    return result;
  };
  for (const type of ['pointermove', 'pointerdown']) {
    win.addEventListener(type, e => {
      if (input?.type !== type || input.start != null || e.target !== canvas || !e.isTrusted) return;
      input.start = now();
      input.was = opened();
    }, true);
  }
  const observer = new MutationObserver(() => {
    const event = input;
    if (event?.type !== 'pointerdown' || event.start == null || event.ready != null ||
        !opened() || opened() === event.was) return;
    event.ready = now() - event.start;
    requestAnimationFrame(() => requestAnimationFrame(() => {event.done = now() - event.start;}));
  });
  for (const node of [card,doc.body])
    observer.observe(node, {attributes:true, attributeFilter:['data-mode','hidden','class']});
  window.qa = {
    open(text) {
      requestPublicOpen(new TextEncoder().encode(text));
      const v = host.view();
      return {...state(), buildings:v.plan.areas.filter(a => a.kind === 'building').length};
    },
    at([x,y,zoom]) { camera = {x,y,zoom}; paint(); },
    reset() { yardUI.dismiss(); workbench.clearObject(); clearHover(); if (selectedId) inspect(null); else paint(); },
    settle() { return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(state())))); },
    permit(q) { return doc.elementFromPoint(q.x,q.y) === canvas && selectionHits(q.pt)[0]?.id === q.id; },
    arm(type) { input = {type}; },
    result() {
      const event = input;
      return new Promise((resolve, reject) => {
        const until = now() + 10000;
        function read() {
          if (event.done != null) {
            input = null;
            const b = card.getBoundingClientRect();
            const visible = !!(b.width && b.height && b.right > 0 && b.left < innerWidth &&
              b.bottom > 0 && b.top < innerHeight && getComputedStyle(card).visibility !== 'hidden');
            resolve({...event,...state(),visible});
          } else if (now() > until) reject(new Error('Input timeout ' + JSON.stringify({...event,...state()})));
          else requestAnimationFrame(read);
        }
        read();
      });
    },
    start(type) { motion = {type, initial: pose(), draws: [], events: [], native: []}; },
    ready() {
      const last = motion.draws.at(-1);
      return !!last && !last.pending && !last.moving && !gesture && !mapFrames.pending() &&
        !doc.querySelector('.nw-camera-layer,.nw-pan-ink') && !canvas.classList.contains('nav-drag') &&
        now() - Math.max(last.end,motion.events.at(-1)?.t || 0) > 240;
    },
    finish() {
      const data = {...motion,...state(),restored:this.ready()};
      motion = null;
      return data;
    }
  };
}
