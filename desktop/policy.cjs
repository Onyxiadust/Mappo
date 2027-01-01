'use strict';
const {createHash} = require('node:crypto');
const home = 'mappo://editor/index.html';
const editor = require('./package.json').editor ?? require('./packaging/identity.cjs').identity;
const {filename:file,sha256:sha,scriptSha256:script} = editor;
const digest = (data,format='hex')=>createHash('sha256').update(data).digest(format);
// The sealed generator emits one literal tag pair. Reject any additional
// script boundary, including noncanonical closing tags, before hashing.
function inlineScriptHash(html) {
  const markers=html.matchAll(/<\/?script/gi);
  const open=markers.next().value, close=markers.next().value;
  if (!open || !close || !markers.next().done ||
      !html.startsWith('<script>',open.index) || !html.startsWith('</script>',close.index))
    throw Error('Unexpected script boundary');
  return digest(html.slice(open.index+'<script>'.length,close.index),'base64');
}
function verify(data) {
  if (data.length!==editor.bytes || digest(data)!==sha) throw Error('Unexpected editor file');
  if (inlineScriptHash(data.toString('utf8'))!==script) throw Error('Unexpected script');
  return data;
}
const csp = [
  "default-src 'none'", "script-src 'sha256-"+script+"'", "style-src 'unsafe-inline'",
  'img-src data: blob:', 'worker-src blob:', "connect-src 'none'", "object-src 'none'",
  "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'"
].join('; ');
const localBlob = url=>typeof url==='string' &&
 /^blob:mappo:\/\/editor\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(url);
const isDocument = ({url,method})=>url===home && method==='GET';
function permitted(req) {
 if (isDocument(req)) return req.resourceType==='mainFrame';
 if (req.method!=='GET')return false;
 if (req.resourceType==='image' && /^data:image\/(webp|png|jpeg);base64,/i.test(req.url))return true;
 return ['image','script','other'].includes(req.resourceType) && localBlob(req.url);
}
function downloadName(name){
 if(typeof name!=='string'||name.length>230||name.trim()!==name||!/\.(json|png)$/i.test(name))return false;
 if(/[\\/:*?"<>|\p{Cc}\p{Cf}]/u.test(name)||name[0]==='.')return false;
 return !/^(con|prn|aux|nul|conin\$|conout\$|(?:com|lpt)[0-9¹²³])$/i.test(name.split('.')[0].trimEnd());
}
function reloadKey(input){
 const key=(input.key||'').toLowerCase();
 return input.type==='keyDown' && (key==='f5'||(key==='r'&&(input.control||input.meta)));
}
function downloadAllowed(page,source,frame,item){
 return !!page && !page.isDestroyed() && source===page && !!frame && frame===page.mainFrame &&
   page.getURL()===home && frame.url===home && localBlob(item.getURL()) && downloadName(item.getFilename());
}
const disabledSwitches=['no-sandbox','disable-web-security','disable-site-isolation-trials',
 'disable-gpu-sandbox','disable-renderer-sandbox','ignore-certificate-errors','allow-running-insecure-content',
 'remote-debugging-port','remote-debugging-pipe','load-extension','disable-extensions-except','disable-blink-features'];
module.exports={editor,home,file,sha,digest,inlineScriptHash,verify,csp,localBlob,permitted,isDocument,downloadName,downloadAllowed,reloadKey,disabledSwitches};
