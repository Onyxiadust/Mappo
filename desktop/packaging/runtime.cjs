'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {readFileSync,lstatSync} = require('node:fs');
const {resolve} = require('node:path');

const version = require('../package.json').devDependencies.electron;
const checks = {
  linux:'fac4e412c83c71d4fe78c098aba46486db84e76e7511bce28dfe914ee2c737a3',
  win32:'995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3'
};
function runtime(platform) {
  assert(Object.hasOwn(checks,platform),'Unknown target');
  assert.match(version,/^\d+\.\d+\.\d+$/);
  return {filename:'electron-v'+version+'-'+platform+'-x64.zip',sha256:checks[platform]};
}
function verifyArchive(platform,folder) {
  const {filename,sha256} = runtime(platform);
  const path = resolve(folder,filename);
  assert(lstatSync(path).isFile(),'Expected a regular Electron archive');
  assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),sha256,'Electron archive digest');
  return path;
}
module.exports={runtime,verifyArchive,version};
if(require.main===module)console.log(verifyArchive(process.argv[2],process.argv[3]));
