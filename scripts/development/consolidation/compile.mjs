// Private pilot compiler. Its only inputs are the staged source tree and
// Engine F manifest. No editor files, history builders or rollback artifacts.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {join, relative, resolve, dirname, basename, sep} from 'node:path';
import {Script} from 'node:vm';
import {collectNativeSources, renderNativeDocument} from '../native-standalone.mjs';

const editor = process.argv[2]==='--editor';
const rox = process.argv[3]==='--rox';
assert(!rox || editor, 'ROX requires the complete offline editor');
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
    '286fb896646b9883b25024c1b1341813b77dc4ec76d35287554f6e3947fe8973','Engine F manifest changed');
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
assert.equal(rows.size,182);
assert.equal(backEdges.length,35);
const nativeReceipt = {modules:rows.size, enginePins:pins.size,
  bodySha256:hash(nativeBody), order, backEdges};

if (elevation) {
  assert.equal(nativeReceipt.bodySha256,
    '05422ade17b3ad34535e1151b4e12babc8269f589242bd65354ce9a1904365e0','Native body changed');
  // Pin the selection contract separately from its editable implementations.
  // A consistent but empty or partial profile cannot become the candidate.
  assert.equal(hash(source(join(pilot,'elevation/profile.json'))),
    '7fe7539ab977c8bebc643f3b401c104ed2fbb5aad5306a4380c44895f14f73eb','Incomplete or changed source profile');
}
if (decorations) assert.equal(hash(source(join(pilot,'decorations/profile.json'))),
  '6191834a6529c06e70774013e704be9c9466d635e308b309f94e3c51aa5a7501','Incomplete decoration profile');
if (landscape) assert.equal(hash(source(join(pilot,'landscape/profile.json'))),
  '6ff3be594f083095629f101c0f20327a3a0b360585a8f9c8bfd3fb3f39ac5fa6','Incomplete landscape profile');
if (camera) assert.equal(hash(source(join(pilot,'camera/profile.json'))),
  '49df074a4579b1eeb7b8bf3b9e702db459cff6cb2115297d6e6e7a5ac9ef44eb','Incomplete camera profile');
if (editor) assert.equal(hash(source(join(pilot,'editor/profile.json'))),
  '73f49fc3e34e9309b3e32629328cfa069eb55a016f9a7ff77470595f07bee8e7','Incomplete editor profile');
const profile = elevation ? linker.linkProfile({
  root,source,order,nativeUnits,acorn,landscape,camera,editor,rox,
  slots:decorations?(await import('./slots.mjs')).sourceSlots:null
}) : null;
if (profile) {
  assert.equal(profile.report.owners,45);
  assert.equal(Object.keys(profile.report.modules).length,76);
  assert.equal(profile.report.providers,228);
  nativeReceipt.profile=profile.report;
  if (decorations) {
    assert.equal(profile.extension.owners,10);
    assert.equal(profile.extension.providers,207);
    assert.equal(Object.keys(profile.extension.modules).length,88);
    nativeReceipt.decorations=profile.extension;
  }
  if (landscape) {
    assert.equal(profile.landscape.owners,17);
    assert.equal(profile.landscape.providers,191);
    assert.equal(Object.keys(profile.landscape.modules).length,98);
    nativeReceipt.landscape=profile.landscape;
  }
  if (camera) {
    assert.equal(profile.camera.owners,10);
    assert.equal(profile.camera.providers,58);
    assert.equal(Object.keys(profile.camera.modules).length,42);
    assert.deepEqual(profile.camera.retired,['landscapePoses','drawSettledLandscape']);
    nativeReceipt.camera=profile.camera;
  }
  if (editor) {
    assert.equal(profile.editor.owners,13);
    assert.equal(profile.editor.providers,72);
    assert.equal(Object.keys(profile.editor.modules).length,47);
    nativeReceipt.editor=profile.editor;
    if (rox) {
      assert.equal(profile.rox?.owners,3);
      assert.equal(profile.rox.providers,7);
      assert.equal(Object.keys(profile.rox.modules).length,7);
      nativeReceipt.rox=profile.rox;
    }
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
  opening=(await import(pathToFileURL(file).href)).startupScreen;
  assert.equal(typeof opening,'string');
  assert(opening.length&&!/<script\b/i.test(opening),'Expected static startup markup');
}
const html = renderNativeDocument(script,opening);
const receipt = {format:1, milestone, entry:name(start), units:[...units.keys()].map(name),
  native:nativeReceipt, inputs, parser:acorn.version, sha256:hash(html), bytes:Buffer.byteLength(html)};
process.stdout.write(JSON.stringify({html,receipt}));
