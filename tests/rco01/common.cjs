// For trusted project builds. No file is discovered by its output name.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {isDeepStrictEqual} = require('node:util');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const reference = 'f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a';
const historyHash = 'fc9138385d35e7ac55a205e082938f5111986153e80a26bede32bbd45f284e4f';
const base = path.resolve(__dirname,'../..');
class Failure extends Error {
  constructor(code, details) { super(code+' '+JSON.stringify(details)); this.code=code; this.details=details; }
}
function requireCheck(ok, code, details={}) { if (!ok) throw new Failure(code,details); }
function opened(file) {
  const target = fs.realpathSync(file);
  const fd = fs.openSync(target,'r');
  try {
    const s=fs.fstatSync(fd,{bigint:true});
    requireCheck(s.isFile(),'EXPECTED_FILE',{file});
    const bytes=fs.readFileSync(fd);
    return {bytes, path:target, size:bytes.length, sha256:sha(bytes), id:s.dev+'/'+s.ino};
  } finally { fs.closeSync(fd); }
}
function history() {
  const data=opened(path.join(base,'scripts/development/rrs/history.json'));
  requireCheck(data.sha256===historyHash,'REFERENCE_MANIFEST_CHANGED');
  const rows=JSON.parse(data.bytes);
  requireCheck(rows.length===52 && new Set(rows.map(r=>r.stage)).size===52,'HISTORY_ROWS');
  return rows;
}
function parseJS(source) {
  // Acorn is a test dependency only. Node's vendored copy is optional.
  let parser;
  try { parser=require('acorn'); }
  catch { parser=require('internal/deps/acorn/acorn/dist/acorn'); }
  requireCheck(parser.version==='8.19.0','ACORN_VERSION',{actual:parser.version});
  return parser.parse(source,{ecmaVersion:'latest'});
}
function script(html) {
  const parts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
  requireCheck(parts.length===1 && !/\bsrc\s*=/i.test(parts[0][1]) && /^\s*<!doctype html>/i.test(html),
    'EDITOR_SHAPE',{inlineScripts:parts.length});
  const source=parts[0][2], start=parts[0].index+parts[0][0].indexOf('>')+1;
  return {source,start,shell:html.slice(0,start)+html.slice(start+source.length)};
}
function writeNew(file, value) {
  // Evidence paths must be fresh. Never overwrite an input or a previous run.
  fs.writeFileSync(file,JSON.stringify(value,null,2)+'\n',{flag:'wx'});
}
module.exports={sha,base,reference,history,opened,parseJS,script,requireCheck,Failure,writeNew,isDeepStrictEqual};
