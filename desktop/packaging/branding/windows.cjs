'use strict';
// Build-time Windows shell resources. Keep the editor, ASAR integrity resource,
// execution manifest and Electron fuses independent of the desktop branding.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {NtExecutable, NtExecutableResource, Resource, Data} = require('resedit');
const {productName, version} = require('../../package.json');
const language = {lang:1033, codepage:1200};
const sizes = [16,20,24,32,40,48,64,96,128,256];
const iconDigest = '441451a825d90a22d75facacc2562ec23ed8c0e2170af7976f16ddeedd0ab603';

function artwork() {
  const file = path.join(__dirname,'MappoStudio.ico.b64');
  const bytes = Buffer.from(fs.readFileSync(file,'ascii'),'base64');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),iconDigest,'Unexpected MappoStudio icon');
  const images = Data.IconFile.from(bytes).icons.map(item=>item.data);
  assert.deepEqual(images.map(image=>image.width || 256),sizes);
  return images;
}

function metadata() {
  assert.equal(productName,'MappoStudio');
  const match = /^(\d+)\.(\d+)\.(\d+)-rst\.(\d+)$/.exec(version);
  assert(match,'Expected a numbered RST desktop version');
  const parts = match.slice(1).map(Number);
  assert(parts.every(n=>n<=65535),'Each Windows version component must fit in 16 bits');
  const [major,minor,patch,revision] = parts;
  const ms = major*65536+minor, ls = patch*65536+revision;
  const fixedInfo = {
    fileVersionMS:ms, fileVersionLS:ls, productVersionMS:ms, productVersionLS:ls,
    fileFlagsMask:63, fileFlags:2, // VS_FF_PRERELEASE
    fileOS:0x40004, fileType:1, fileSubtype:0, fileDateMS:0, fileDateLS:0
  };
  // Publisher-supplied application notice. Electron retains its own LICENSE.
  const values = {
    FileDescription:productName, InternalName:productName, OriginalFilename:productName+'.exe',
    ProductName:productName, ProductVersion:version, FileVersion:parts.join('.'),
    LegalCopyright:'Copyright © 2026 Jeremy Europe'
  };
  return {fixedInfo,values};
}

function single(entries,type) {
  const matches = entries.filter(r=>r.type===type);
  assert.equal(matches.length,1,'Expected one resource of type '+type);
  assert.equal(matches[0].id,1);
  assert.equal(matches[0].lang,language.lang);
  return matches[0];
}

function apply(filename) {
  const exe = NtExecutable.from(fs.readFileSync(filename));
  const resources = NtExecutableResource.from(exe);
  const {entries} = resources;
  const group = single(entries,14);
  single(entries,16);
  const {fixedInfo,values} = metadata();
  const info = Resource.VersionInfo.create(language.lang,fixedInfo,[{...language,values}]);
  info.outputToResourceEntries(entries);
  Resource.IconGroupEntry.replaceIconsForResource(entries,group.id,group.lang,artwork());
  resources.outputResource(exe);
  fs.writeFileSync(filename,Buffer.from(exe.generate()));
}

function verify(filename) {
  const exe = NtExecutable.from(fs.readFileSync(filename));
  const {entries} = NtExecutableResource.from(exe);
  single(entries,14);
  single(entries,16);
  const [info] = Resource.VersionInfo.fromEntries(entries);
  const {fixedInfo,values} = metadata();
  assert.deepEqual(info.fixedInfo,fixedInfo,'Windows fixed version');
  assert.deepEqual(info.getAllLanguagesForStringValues(),[language]);
  assert.deepEqual(info.getStringValues(language),values,'Windows product identity');
  const [group] = Resource.IconGroupEntry.fromEntries(entries);
  const icons = entries.filter(r=>r.type===3);
  assert.equal(icons.length,sizes.length);
  assert.equal(group.icons.length,sizes.length);
  artwork().forEach((image,i)=>{
    const slot = group.icons[i];
    const icon = icons.find(item=>item.id===slot.iconID && item.lang===group.lang);
    assert(icon,'Missing Windows icon resource');
    const size = sizes[i] % 256;
    assert.deepEqual([slot.width,slot.height,slot.planes,slot.bitCount,slot.dataSize],
      [size,size,1,32,image.bin.byteLength]);
    assert(Buffer.from(icon.bin).equals(Buffer.from(image.bin)),'Windows icon differs at '+sizes[i]+' px');
  });
  console.log('PASS Windows branding',values.ProductName,values.ProductVersion,values.FileVersion,sizes.length,'icons');
}
module.exports = {apply,verify};
