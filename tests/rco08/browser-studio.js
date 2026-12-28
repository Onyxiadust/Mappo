// Observe live Studio requests without changing them. Retain one regional
// request for a second, independent run on an identical worker program.
(() => {
  const studio = 'Mappo Generation Studio';
  const Native = window.Worker;
  const make = URL.createObjectURL, urls = new Map();
  const revoke = URL.revokeObjectURL;
  URL.createObjectURL = function(blob) {
    const url = make.call(this,blob);
    if (blob.type==='text/javascript') urls.set(url,blob);
    return url;
  };
  URL.revokeObjectURL = function(url) {
    urls.delete(url);
    return revoke.call(this,url);
  };
  let program, regional, view;
  const actual = {};
  window.Worker = class extends Native {
    constructor(url,options) {
      super(url,options);
      if (options?.name!==studio) return;
      program = urls.get(url);
      this.samples = new Map();
      this.addEventListener('message',event => {
        const {id,result} = event.data;
        const kind = this.samples.get(id);
        if (!kind || !event.isTrusted || !result?.bytes) return;
        if (kind==='terrain') this.terrain=structuredClone(result);
        actual[kind] = new TextDecoder().decode(result.bytes);
        this.samples.delete(id);
      });
    }
    postMessage(data,...args) {
      if (this.samples) {
        const {id,request} = data;
        if (request.recipe?.seed===window.workerTest.landSeed) {
          this.samples.set(id,request.kind);
          if (request.kind==='regional') {
            regional = structuredClone(request);
            // The live worker reuses its verified terrain. A fresh replay
            // worker needs the corresponding observed reply explicitly.
            if (regional.fromTerrain) {
              if (!this.terrain) throw Error('Missing observed terrain');
              regional.source=structuredClone(this.terrain);
              delete regional.fromTerrain;
            }
          }
        }
        if (regional && request.kind==='overview') view = structuredClone(request.view);
      }
      return super.postMessage(data,...args);
    }
  };
  window.studioPreviewData = () => actual;
  window.studioReplay = async () => {
    if (!program || !regional || !view) throw Error('Missing preview request');
    // Issued IDs feed artwork variation. Give the detached survey the
    // same fixed identifiers in each browser without touching the live
    // editor or the original worker and its entropy source.
    const text = new TextDecoder().decode(regional.source.bytes);
    const {project:{world},documentId} = JSON.parse(text);
    const namespaces = world.allocation.namespaces;
    if (namespaces.length!==1) throw Error('Unexpected preview namespace');
    const replacements = [[world.id,'w:'+'a'.repeat(32)],
      [namespaces[0].namespace,'b'.repeat(32)],[documentId,'d:'+'c'.repeat(32)]];
    const rename = s => replacements.reduce((v,[from,to])=>v.replaceAll(from,to),s);
    const seen = new WeakSet();
    function fix(value) {
      if (typeof value==='string') return rename(value);
      if (!value || typeof value!=='object' || seen.has(value) || ArrayBuffer.isView(value)) return value;
      seen.add(value);
      if (value instanceof Map) {
        const pairs = Array.from(value);
        value.clear();
        for (const [k,v] of pairs) value.set(fix(k),fix(v));
      } else if (value instanceof Set) {
        const items = Array.from(value);
        value.clear();
        for (const item of items) value.add(fix(item));
      } else {
        for (const k of Object.keys(value)) value[k]=fix(value[k]);
      }
      return value;
    }
    fix(regional);
    regional.source.bytes = new TextEncoder().encode(rename(text));
    const url = URL.createObjectURL(program);
    const copy = new Native(url,{name:studio});
    try {
      function send(id,request) {
        return new Promise((resolve,reject) => {
          const timeout = setTimeout(()=>reject(Error('Preview timeout')),120000);
          copy.onerror = e => reject(Error(e.message));
          copy.onmessage = event => {
            const data = event.data;
            if (!event.isTrusted || data.id!==id || data.stage || data.ready) return;
            clearTimeout(timeout);
            if (data.error) reject(Error(data.error));
            else resolve(data);
          };
          copy.postMessage({id,request});
        });
      }
      const scene = await send(1,regional);
      const pose = {...view,w:896,h:640,coverage:63,detail:42};
      const {image} = await send(2,{kind:'overview',view:pose});
      if (!image || image.width!==896 || image.height!==640) throw Error('No Studio bitmap');
      const canvas = document.createElement('canvas');
      canvas.width=image.width;
      canvas.height=image.height;
      const ctx=canvas.getContext('2d');
      ctx.drawImage(image,0,0);
      image.close();
      const bytes=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      if (!bytes.some(b=>b!==bytes[0])) throw Error('Empty preview');
      const hash=await crypto.subtle.digest('SHA-256',bytes);
      const rgba=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
      return {scene:new TextDecoder().decode(scene.result.bytes),pose,rgba};
    } finally {
      copy.terminate();
      URL.revokeObjectURL(url);
    }
  };
})();
