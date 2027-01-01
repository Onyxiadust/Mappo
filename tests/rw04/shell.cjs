// Compare the shell independently of the product compiler. Only the startup
// markup between the original body and header may differ from RRS-05.
const assert=require('node:assert/strict');
const {sha}=require('../rco01/common.cjs');
const candidate=require('./reference.json');

module.exports=function verifyShell(original,current){
  const boundary='<body><header>';
  const pos=original.indexOf(boundary);
  assert(pos>=0 && original.lastIndexOf(boundary)===pos,'Expected one body/header boundary');
  const start=pos+'<body>'.length;
  const end=start+current.length-original.length;
  assert(end>start,'Missing startup markup');
  assert.match(current.slice(start,end),/\bid=["']nw-startup["']/);
  assert.equal(sha(current.slice(0,start)+current.slice(end)),sha(original),'Unreviewed shell edit');
  const digest=sha(current);
  assert.equal(digest,candidate.shellSha256,'Unexpected startup shell');
  return digest;
};
