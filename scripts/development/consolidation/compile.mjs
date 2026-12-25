// Private pilot compiler. Its only inputs are the staged source tree and
// Engine F manifest. No editor files, history builders or rollback artifacts.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join, relative, resolve, dirname, basename, sep} from 'node:path';
import {Script} from 'node:vm';
import {collectNativeSources, renderNativeDocument} from '../native-standalone.mjs';

const editor = process.argv[2]==='--editor';
const camera = editor || process.argv[2]==='--camera';
const landscape = camera || process.argv[2]==='--landscape';
const decorations = landscape || process.argv[2]==='--decorations';
const elevation = decorations || process.argv[2]==='--elevation';
const milestone = editor?'RCO-07':camera?'RCO-06':landscape?'RCO-05':decorations?'RCO-04':elevation?'RCO-03':'RCO-02';
const acorn = createRequire(import.meta.url)('internal/deps/acorn/acorn/dist/acorn');
assert.equal(acorn.version, '8.19.0', 'Use the qualified Node 24.24.0 toolchain');
const root = resolve(import.meta.dirname, '../../..');
const native = join(root, 'src/native');
const pilot = join(root, 'src/consolidation');
const start = join(pilot, landscape?'entry-landscape.js':'entry.js');
const preview = join(native, 'preview-app.js');
const name = file => relative(root, file).split(sep).join('/');
const hash = value => createHash('sha256').update(value).digest('hex');
const inputs = {};
function source(file) {
  const data = readFileSync(file);
  inputs[name(file)] = hash(data);
  return data.toString('utf8');
}
const manifest = JSON.parse(source(join(native,'engine/manifest.json')));
if (elevation) {
  // The private profile must retain the independently qualified native graph.
  assert.equal(inputs['src/native/engine/manifest.json'],
    '60dcec69445d02b3b68e996fbc1ce9b15269a07472723919f5caf86074155834','Engine F manifest changed');
}
const pins = new Map(manifest.modules.map(row => [row.name, row.sha256]));
assert.equal(pins.size,57);
for (const [file, pin] of pins) {
  assert(/^[a-z0-9-]+\.js$/.test(file));
  const path = join(native,'engine',file);
  source(path);
  assert.equal(inputs[name(path)], pin, 'Engine F identity mismatch in ' + file);
}
const resolveNative = file => dirname(file) === native && pins.has(basename(file))
  ? join(native, 'engine', basename(file)) : file;
const linker = elevation ? await import('./link.mjs') : null;
const nativeUnits = new Map();

// Parse before combining. Check the names against the actual exporting file,
// including imports where flattening could otherwise conceal a missing export.
function inspect(file, text, isNative) {
  const tokens = [];
  const tree = acorn.parse(text, {ecmaVersion:'latest', sourceType:'module',
    onToken: isNative ? undefined : tokens});
  const imports = [], exports = [], body = [];
  for (const statement of tree.body) {
    if (statement.type === 'ImportDeclaration') {
      const path = statement.source.value;
      assert(/^\.{1,2}\/[a-z0-9./-]+\.js$/.test(path) && !statement.attributes?.length,
        'Unsupported import ' + path + ' in ' + name(file));
      const target = resolve(dirname(file),path);
      const names = statement.specifiers.map(spec => {
        assert(spec.type === 'ImportSpecifier' && spec.imported.type === 'Identifier',
          'Only named imports in ' + name(file));
        if (isNative) assert.equal(spec.local.name,spec.imported.name,'Native import alias');
        return [spec.imported.name,spec.local.name];
      });
      assert(names.length, 'Require explicit imports from ' + path);
      imports.push({file:isNative ? resolveNative(target) : target, names});
      continue;
    }
    let node = statement;
    if (statement.type.startsWith('Export')) {
      assert(statement.type === 'ExportNamedDeclaration' && statement.declaration,
        'Only named declarations in ' + name(file));
      node = statement.declaration;
      if (node.type === 'VariableDeclaration') {
        assert.equal(node.kind, 'const', 'Mutable exports need live bindings');
        for (const {id} of node.declarations) {
          assert.equal(id.type,'Identifier');
          exports.push(id.name);
        }
      } else {
        assert(['FunctionDeclaration','ClassDeclaration'].includes(node.type));
        exports.push(node.id.name);
      }
    }
    if (!isNative) body.push(text.slice(node.start,node.end));
  }
  if (!isNative) {
    assert.equal(tokens.filter(t => t.type.keyword === 'import').length, imports.length,
      'Dynamic import and import.meta are outside the offline module contract');
  } else if (linker) {
    nativeUnits.set(name(file),linker.nativeUnit(text,tree));
  }
  return {imports, exports, body:body.join('\n')};
}
function checkImport(file, dep, row) {
  for (const [key] of dep.names)
    assert(row?.exports.includes(key), 'Unresolved import ' + key + ' from ' + name(dep.file) + ' in ' + name(file));
}

// Keep the qualified native graph as a single lexical scope. The same DFS
// handles existing cycles and initialization order in the ordinary preview.
const rows = new Map();
const nativeBody = await collectNativeSources(resolveNative, file => {
  const text = source(file);
  rows.set(file,inspect(file,text,true));
  return text;
});
// The existing native scope is shared. Check it as a module to also reject
// duplicate top-level functions which a classic function body would allow.
acorn.parse(nativeBody, {ecmaVersion:'latest', sourceType:'module'});
const visiting = new Set(), done = new Set(), backEdges = [], order = [];
function review(file) {
  if (done.has(file)) return;
  visiting.add(file);
  for (const dep of rows.get(file).imports) {
    checkImport(file,dep,rows.get(dep.file));
    if (visiting.has(dep.file)) backEdges.push([name(file),name(dep.file)]);
    else review(dep.file);
  }
  visiting.delete(file);
  done.add(file);
  order.push(name(file));
}
review(preview);
assert.equal(done.size,rows.size);
assert.equal(rows.size,179);
assert.equal(backEdges.length,35);
const nativeReceipt = {modules:rows.size, enginePins:pins.size,
  bodySha256:hash(nativeBody), order, backEdges};

if (elevation) {
  assert.equal(nativeReceipt.bodySha256,
    '9d64af8167ca61dc261ff9e3044d2a52e8943e5d1eec95ed2c75ade5086bd827','Native body changed');
  // Pin the selection contract separately from its editable implementations.
  // A consistent but empty or partial profile cannot become the candidate.
  assert.equal(hash(source(join(pilot,'elevation/profile.json'))),
    'a22106c9509e2b2645286799e5ebbcfac48c75541bac23295f3326242595e6d7','Incomplete or changed source profile');
}
if (decorations) assert.equal(hash(source(join(pilot,'decorations/profile.json'))),
  '6191834a6529c06e70774013e704be9c9466d635e308b309f94e3c51aa5a7501','Incomplete decoration profile');
if (landscape) assert.equal(hash(source(join(pilot,'landscape/profile.json'))),
  'e16008826d69d9cb98ce0d5d83d34f11d1b00cde005f0e8d5dd17fe6ff9d8697','Incomplete landscape profile');
if (camera) assert.equal(hash(source(join(pilot,'camera/profile.json'))),
  'd634289ea35524eda5a5b16edc0153a8dd64d86a364cbdaa994065eb3ea4b2e2','Incomplete camera profile');
if (editor) assert.equal(hash(source(join(pilot,'editor/profile.json'))),
  'c7340b415b2de3a512817531797bcf42df067524e78c3b23719b2c2545e15003','Incomplete editor profile');
const profile = elevation ? linker.linkProfile({
  root,source,order,nativeUnits,acorn,landscape,camera,editor,
  slots:decorations?(await import('./slots.mjs')).sourceSlots:null
}) : null;
if (profile) {
  assert.equal(profile.report.owners,45);
  assert.equal(Object.keys(profile.report.modules).length,72);
  assert.equal(profile.report.providers,221);
  nativeReceipt.profile=profile.report;
  if (decorations) {
    assert.equal(profile.extension.owners,10);
    assert.equal(profile.extension.providers,207);
    assert.equal(Object.keys(profile.extension.modules).length,88);
    nativeReceipt.decorations=profile.extension;
  }
  if (landscape) {
    assert.equal(profile.landscape.owners,17);
    assert.equal(profile.landscape.providers,187);
    assert.equal(Object.keys(profile.landscape.modules).length,96);
    nativeReceipt.landscape=profile.landscape;
  }
  if (camera) {
    assert.equal(profile.camera.owners,10);
    assert.equal(profile.camera.providers,66);
    assert.equal(Object.keys(profile.camera.modules).length,45);
    assert.deepEqual(profile.camera.retired,['landscapePoses','drawSettledLandscape']);
    nativeReceipt.camera=profile.camera;
  }
  if (editor) {
    assert.equal(profile.editor.owners,12);
    assert.equal(profile.editor.providers,64);
    assert.equal(Object.keys(profile.editor.modules).length,39);
    nativeReceipt.editor=profile.editor;
  }
  nativeReceipt.previewBodySha256=hash(profile.body);
}

// Each new module gets its own lexical scope. Pass only the explicitly
// imported bindings. The pilot never sees private native identifiers.
const units = new Map(), parts = [];
function emit(file) {
  if (units.has(file)) return units.get(file);
  assert(!visiting.has(file), 'Circular pilot import at ' + name(file));
  visiting.add(file);
  const boundary = file === preview;
  assert(boundary || file.startsWith(pilot + sep), 'Import outside candidate graph ' + name(file));
  const row = boundary ? {imports:[],exports:rows.get(file).exports,body:profile?.body??nativeBody}
                       : inspect(file,source(file),false);
  const params = [], args = [];
  for (const dep of row.imports) {
    const child = emit(dep.file);
    checkImport(file,dep,child);
    params.push('{' + dep.names.map(([key,local]) => key + ':' + local).join(',') + '}');
    args.push(child.id);
  }
  visiting.delete(file);
  const id = '__unit' + units.size;
  const code = 'const ' + id + '=(function(' + params.join(',') + '){\n' +
    row.body + '\nreturn {' + row.exports.join(',') + '};\n})(' + args.join(',') + ');';
  parts.push(code);
  const unit = {id,exports:row.exports};
  units.set(file,unit);
  return unit;
}
emit(start);
assert(units.has(preview), 'Missing native entry import');
assert(landscape ? inputs['src/consolidation/landscape/ground-detail.js'] : units.has(join(pilot,'landscape/ground-detail.js')), 'Missing required ground-detail.js import');
const script = "(function(){\n'use strict';\n" + parts.join('\n') + '\n})();';
new Script(script,{filename:milestone+'-inline.js'});
let opening='';
if(editor){
  const file=join(pilot,'editor/startup/screen.js');
  source(file);
  opening=(await import(file)).startupScreen;
  assert.equal(typeof opening,'string');
  assert(opening.length&&!/<script\b/i.test(opening),'Expected static startup markup');
}
const html = renderNativeDocument(script,opening);
const receipt = {format:1, milestone, entry:name(start), units:[...units.keys()].map(name),
  native:nativeReceipt, inputs, parser:acorn.version, sha256:hash(html), bytes:Buffer.byteLength(html)};
process.stdout.write(JSON.stringify({html,receipt}));
