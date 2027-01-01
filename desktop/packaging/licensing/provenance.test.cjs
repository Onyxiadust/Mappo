'use strict';
// Historical archives and permission records stay outside the application.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {readFileSync, readdirSync} = require('node:fs');
const path = require('node:path');
const {test} = require('node:test');
const {gunzipSync} = require('node:zlib');
const record = require('./provenance.json');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = file => readFileSync(path.join(__dirname,file),'utf8');

function checkProject(row, bytes) {
  assert.equal(sha(bytes),row.projectSha256,row.name);
  assert.equal(bytes.length,row.projectBytes);
  const map = JSON.parse(bytes);
  assert.equal(map.project.world.name,row.name);
  assert.equal(map.palette.libraries.length,1);
  const {pack} = map.palette.libraries[0];
  assert.equal(pack.name,'The Wild Kingdom');
  assert.equal(pack.metadata.author,'MappoStudio');
  assert.equal(pack.metadata.license,'');
  assert.deepEqual(pack.resources,[]);
  assert.equal(pack.recipes.length,row.solidFills);
  for (const recipe of pack.recipes) assert.equal(recipe.material.kind,'solid');
  if (row.camera) assert.deepEqual(map.workspace.view.camera,row.camera);
}

test('starter and gallery match archived project and thumbnail fingerprints',async () => {
  const {highPassProject} = await import('../../../src/consolidation/elevation/examples/high-pass.js');
  const {nwSampleWorlds} = await import('../../../src/consolidation/elevation/examples/catalogue.js');
  checkProject(record.starter,Buffer.from(highPassProject,'base64'));
  const samples = nwSampleWorlds();
  assert.deepEqual(samples.map(s => s.name),record.gallery.map(s => s.name));
  samples.forEach(({archive,thumbnail},i) => {
    const row = record.gallery[i];
    checkProject(row,gunzipSync(Buffer.from(archive,'base64'),{maxOutputLength:1024*1024}));
    assert.match(thumbnail,/^data:image\/webp;base64,/);
    assert.equal(sha(Buffer.from(thumbnail.split(',')[1],'base64')),row.webpSha256);
    assert.match(row.capturePngSha256,/^[a-f0-9]{64}$/);
    assert.match(row.draftSha256,/^[a-f0-9]{64}$/);
  });
});

test('Windows icon, decoration drawing sources and catalog match the review',() => {
  const ico = Buffer.from(read('../branding/MappoStudio.ico.b64'),'base64');
  assert.equal(sha(ico),record.icon.icoSha256);
  const dir = '../../../src/consolidation/decorations/';
  const files = readdirSync(path.join(__dirname,dir,'art')).filter(f => f.endsWith('.js')).sort();
  assert.equal(files.length,record.drawing.artModules);
  const manifest = files.map(f => f+' '+sha(read(dir+'art/'+f).replaceAll('\r\n','\n'))+'\n').join('');
  assert.equal(sha(manifest),record.drawing.artManifestSha256,'Review decoration drawing changes');
  // The catalog uses editor-only module imports. Count its literal registration keys.
  const tags = read(dir+'catalog/tags.js');
  const keys = [...tags.matchAll(/^ +add\('([^']+)'/gm)].flatMap(m => m[1].split(' '));
  assert.equal(new Set(keys).size,record.drawing.catalogEntries);
});

test('CC0 metadata remains scoped to specific examples',async () => {
  const {NW_GALLERY,nwGalleryTheme} = await import('../../../src/native/preview-gallery.js');
  const {nwCreatorStarterPack} = await import('../../../src/native/preview-creator-handbook.js');
  const {NW_GALLERY_EXAMPLES} = await import('../../../src/native/preview-gallery-examples.js');
  const scope = record.cc0Metadata;
  const materials = {};
  for (const i of NW_GALLERY.keys()) {
    const theme = nwGalleryTheme(i);
    const {pack} = theme.materials.libraries[0];
    for (const item of [theme,pack,theme.artwork]) assert.equal(item.metadata.license,'CC0-1.0');
    materials[theme.name] = pack.resources.length;
    assert.equal(theme.artwork.resources.length,scope.roofsPerTheme);
  }
  assert.deepEqual(materials,scope.galleryMaterials);
  const diagnostics = nwCreatorStarterPack();
  assert.equal(diagnostics.metadata.license,'CC0-1.0');
  assert.equal(diagnostics.recipes.length,scope.diagnosticRecipes);
  const references = Object.keys(NW_GALLERY_EXAMPLES);
  assert.equal(references.length,9);
  assert.deepEqual(references.filter(key => NW_GALLERY_EXAMPLES[key].metadata?.license==='CC0-1.0'),
    scope.referenceTopLevelLabels);
});

function checkPermissions(status) {
  for (const key of ['contributorAndPublisherRights','commissionedAndReferenceInputs','authorityForCC0Dedications']) {
    const item = status[key];
    if (item === 'awaiting-publisher-confirmation') continue;
    assert.equal(item?.status,'documented',key);
    for (const field of ['evidenceReference','scope','reviewer']) {
      assert.match(item[field],/\S/,key+' requires '+field);
    }
    assert.match(item.reviewDate,/^\d{4}-\d{2}-\d{2}$/);
  }
}

test('a rights decision requires a scoped publisher record',() => {
  checkPermissions(record.externalPermissions);
  for (const decision of [undefined,true,{status:'documented'}]) {
    assert.throws(() => checkPermissions({...record.externalPermissions,authorityForCC0Dedications:decision}),
      /authorityForCC0Dedications/);
  }
});

// Optional local archive verification. Do not put private evidence in the depot.
if (process.env.MAPPO_RL15_ARCHIVE) test('archived generation and capture inputs match the review',() => {
  const fromArchive = file => readFileSync(path.join(process.env.MAPPO_RL15_ARCHIVE,file));
  const {generator} = record;
  assert.equal(sha(fromArchive('previous/'+generator.editor)),generator.editorSha256);
  assert.equal(sha(read('../../../tests/rdensity01/world.json').replaceAll('\r\n','\n')),generator.baseRecipeSha256);
  for (const [script,digest] of Object.entries(generator.rl15ScriptSha256)) {
    assert.equal(sha(fromArchive(script)),digest,script);
  }
  for (const row of record.gallery) {
    const base = row.name.replaceAll(' ','-');
    assert.equal(sha(fromArchive('drafts/'+row.recipe.draft+'.json')),row.draftSha256);
    assert.equal(sha(fromArchive('shots/'+base+'.mappo.png')),row.capturePngSha256);
    assert.equal(sha(fromArchive('thumbs/'+base+'.webp')),row.webpSha256);
    checkProject(row,fromArchive('checkpoint/Examples/'+base+'.mappo.json'));
  }
});

if (process.env.MAPPO_ICON_SVG) test('retained folded-map vector matches the review',() => {
  assert.equal(sha(readFileSync(process.env.MAPPO_ICON_SVG)),record.icon.svgSha256);
});
