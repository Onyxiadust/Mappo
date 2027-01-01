// Put the verified single-file editor in an otherwise empty input directory.
// Tauri serves these exact bytes as the local editor, with no development URL.
import {createHash} from 'node:crypto';
import {copyFileSync,existsSync,lstatSync,mkdirSync,readFileSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';

const artifacts=resolve(import.meta.dirname,'../artifacts');
const source=process.argv[2]?resolve(process.argv[2]):join(artifacts,'rox');
const output=join(artifacts,'rox-shell');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const pin=process.argv[3];
const receipt=JSON.parse(readFileSync(join(source,'receipt.json')));
const editor=join(source,'MappoStudio-ROX-01.html');
const bytes=readFileSync(editor);
assert.equal(receipt.milestone,'ROX-01');
assert.equal(bytes.length,receipt.bytes);
assert.equal(sha(bytes),receipt.sha256);
if(pin)assert.equal(receipt.sha256,pin);
mkdirSync(output,{recursive:true});
assert(lstatSync(output).isDirectory());
const target=join(output,'index.html');
if(existsSync(target))assert(lstatSync(target).isFile());
assert(!readdirSync(output).some(f=>f!=='index.html'),'Unexpected files in shell directory');
copyFileSync(editor,target);
assert.equal(sha(readFileSync(target)),receipt.sha256);
console.log(JSON.stringify({name:'index.html',bytes:bytes.length,sha256:receipt.sha256}));
