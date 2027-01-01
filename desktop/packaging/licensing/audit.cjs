'use strict';
// Packaging only. A byte match is evidence of identity, not proof of rights.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {gunzipSync}=require('node:zlib');
const desktop=path.resolve(__dirname,'../..');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const notice='THIRD-PARTY-NOTICES.txt';
const usage='MAP-USAGE.txt';
const {version,ffmpeg}=require('../runtime.cjs');
const runtime={
  linux:{
    'LICENSES.chromium.html':'c53638bf45845d195cc3db2c21163eb4b515e7c8e4dd2d3637881d4be235f1b8'
  },
  win32:{
    'LICENSES.chromium.html':'438eec3367c72097014af514ec0b7ddb3c8cc0830f7f699ab396931ed96ee888',
    'd3dcompiler_47.dll':'f5c95e919b4ffa1ac71049cd45b9f986d2965e6888395ca2806337985334fa56',
    'dxcompiler.dll':'c1a1c8f26b93f7ad453c7b3ffbdf9ebb48c6f695f0665095f41eb502eaa7147e'
  }
};

function regular(root,name){
  const file=path.join(root,name);
  assert(fs.lstatSync(file).isFile(),'Expected a regular file '+name);
  return fs.readFileSync(file);
}

function dependencies(packages){
  const rows=Object.entries(packages).filter(([key])=>key).map(([key,p])=>{
    assert(p.dev===true && p.license,'Review runtime dependency or missing license '+key);
    return [key,p.version,p.license,p.integrity];
  }).sort();
  // A change in a dependency, license expression or tarball needs review.
  assert.equal(sha(JSON.stringify(rows)),'c68065be4bf85f5cbb272064ce33ea32f2fb2adfd2faa740f9bbc188f6600f56',
    'Review desktop dependency licenses');
  return rows;
}

function assets(html){
  assert.doesNotMatch(html,/@font-face|\bnew\s+FontFace\b|data:font\//i,'Review embedded font');
  // The sealed editor contains one project and four WebP/gzip gallery pairs.
  const blocks=html.match(/[A-Za-z0-9+/]{80,}={0,2}/g)??[];
  assert.equal(blocks.length,9,'Review embedded resources');
  assert.equal((html.match(/data:image\/webp;base64,/gi)??[]).length,4,'Review embedded images');
  const reviewed=require('./assets.json');
  return blocks.map((text,i)=>{
    const bytes=Buffer.from(text,'base64'),asset=reviewed[i];
    assert.equal(sha(bytes),asset.sha256,'Review embedded asset '+asset.name);
    if(asset.type==='webp'){
      assert.equal(bytes.toString('ascii',8,12),'WEBP');
    }else{
      const data=asset.type==='gzip'?gunzipSync(bytes,{maxOutputLength:1024*1024}):bytes;
      const map=JSON.parse(data);
      assert.equal(map.format,'mappo-project');
      assert.deepEqual(map.palette.libraries.map(({pack})=>[pack.name,pack.metadata.author,pack.resources]),
        [['The Wild Kingdom','MappoStudio',[]]]);
    }
    return asset.name;
  });
}

function mapUsage(folder){
  const bytes=regular(folder,usage);
  assert(bytes.equals(regular(desktop,usage)),'Changed packaged map usage terms');
  // Pin the reviewed grant separately from its copy in the build tree.
  assert.equal(sha(bytes.toString('utf8').replace(/\r\n/g,'\n')),
    '11c3a7039aacb5bde8e8304c1f0b586efa37e7b750d636cec8a29bfedebe3c52',
    'Review changes to customer map usage terms');
  assert(regular(desktop,'START-HERE.txt').includes(usage),'Missing guide link to map terms');
}

function compilerNotices(folder,platform,index){
  const name='DXC-ThirdPartyNotices.txt';
  if(platform!=='win32'){
    assert(!fs.lstatSync(path.join(folder,name),{throwIfNoEntry:false}),'Unexpected Windows compiler notices');
    return [];
  }
  // Dawn's pinned DirectXShaderCompiler revision and source URL are recorded in microsoft.md.
  assert.equal(sha(regular(folder,name)),'19512a5d0a015ef16d167272c164da49a604614a786206212a80ad486ed0be6d',
    'Review Windows compiler notices');
  assert(index.includes(name),'Missing link to Windows compiler notices');
  return [name];
}

function verify(folder,platform){
  mapUsage(folder);
  assert(Object.hasOwn(runtime,platform),'Unknown target');
  const {member,librarySha256}=ffmpeg(platform);
  const upstream={[member]:librarySha256,LICENSE:'5154e165bd6c2cc0cfbcd8916498c7abab0497923bafcd5cb07673fe8480087d',...runtime[platform]};
  for(const [name,expected] of Object.entries(upstream)){
    assert.equal(sha(regular(folder,name)),expected,'Review runtime file '+name);
  }
  const index=regular(folder,notice);
  assert(index.equals(regular(desktop,notice)),'Changed packaged notices');
  assert.equal(version,'45.8.2','Review runtime notices after upgrade');
  for(const text of ['Electron '+version,'LICENSES.chromium.html','FFmpeg','Node.js']){
    assert(index.includes(text),'Missing attribution '+text);
  }
  const sources=index.toString('utf8').split(/\r?\n/).filter(line=>line.startsWith('MappoStudio-FFmpeg-'));
  assert.deepEqual(sources,['MappoStudio-FFmpeg-'+version+'-win32-x64-chromium-source.zip'],
    'Expected one matching Windows FFmpeg companion');
  const notices=[notice,'LICENSE','LICENSES.chromium.html',...compilerNotices(folder,platform,index)];
  const packages=dependencies(require('../../package-lock.json').packages);
  const editor=regular(folder,path.join('resources',require('../../policy.cjs').file));
  const names=assets(editor.toString('utf8'));
  return {platform,version,developmentPackages:packages.length,assets:names,mapUsage:usage,notices};
}
module.exports={verify,dependencies,assets,mapUsage,compilerNotices};
if(require.main===module)console.log(JSON.stringify(verify(...process.argv.slice(2))));
