"""Audit Linux file access during a clean standalone build and a compiler replay."""
from pathlib import Path
import runpy
from tempfile import TemporaryDirectory
import argparse, ctypes, hashlib, json, os, shutil, struct, subprocess

PREVIEW=runpy.run_path(str(Path(__file__).resolve().parents[1]/'current_preview.py'))['current_preview']()
CURRENT=PREVIEW['reference']
DIGEST=CURRENT['sha256']
BUILD='scripts/development/consolidation/build.mjs'
COMPILER='scripts/development/consolidation/compile.mjs'
ROLLBACK='rollback/MappoStudio-before-F.html'
OUTPUT='artifacts/preview/'+PREVIEW['filename']
HASH=lambda b:hashlib.sha256(b).hexdigest()
ACCESS,OVERFLOW,DIRECTORY=1,0x4000,0x40000000
HEADER=struct.Struct('iIII')


def observe(root, command, temp):
    # Observe access at the kernel boundary, including asynchronous Node reads.
    # Start with a fresh tree. Outputs and ephemeral compiler copies are separate.
    lib=ctypes.CDLL(None,use_errno=True)
    fd=lib.inotify_init1(os.O_CLOEXEC|os.O_NONBLOCK)
    assert fd>=0,ctypes.get_errno()
    watches={}
    try:
        for path in [root,*sorted(p for p in root.rglob('*') if p.is_dir())]:
            wd=lib.inotify_add_watch(fd,os.fsencode(path),ACCESS)
            assert wd>=0,ctypes.get_errno()
            watches[wd]=path
        result=subprocess.run(command,cwd=root,env={'PATH':os.environ['PATH'],'TMPDIR':str(temp)},
                              capture_output=True,timeout=240)
        assert result.returncode==0,result.stderr[:1400]
        seen=set()
        while True:
            try:
                chunk=os.read(fd,1024*1024)
            except BlockingIOError:
                break
            pos=0
            while pos<len(chunk):
                wd,mask,cookie,n=HEADER.unpack_from(chunk,pos)
                pos+=HEADER.size
                assert not mask&OVERFLOW,'incomplete access log'
                name=os.fsdecode(chunk[pos:pos+n].rstrip(b'\0'))
                pos+=n
                if not mask&DIRECTORY and name:
                    seen.add((watches[wd]/name).relative_to(root).as_posix())
        assert len(seen)>500
        return sorted(seen),result.stdout
    finally:
        os.close(fd)


def audit(source,expected):
    with TemporaryDirectory(prefix='mappo-audit-') as tmp:
        tmp=Path(tmp)
        parent=tmp/'inputs'
        stage=tmp/'stage'
        temp=tmp/'temp'
        temp.mkdir()
        shutil.copytree(source,parent,ignore=shutil.ignore_patterns('artifacts'))
        assert [str(x.relative_to(parent)) for x in parent.rglob('*.html')]==[ROLLBACK]
        assert not (parent/'scripts/development/rrs').exists()
        assert not any(parent.rglob('*.py')) and not any(parent.rglob('*.patch'))
        pack=json.loads((parent/'package.json').read_bytes())
        assert pack['scripts']['build:preview']==pack['scripts']['build:rrs']=='node '+BUILD+' --preview'
        assert pack['scripts']['verify:preview']==pack['scripts']['verify:rrs']=='node '+BUILD+' --preview --verify'
        (parent/'artifacts').mkdir()
        cmd=['node','--permission','--allow-child-process','--allow-fs-read='+str(parent),
             '--allow-fs-read='+str(temp),'--allow-fs-write='+str(temp),
             '--allow-fs-write='+str(parent/'artifacts'),BUILD,'--preview']
        reads,_=observe(parent,cmd,temp)
        assert [k for k in reads if k.endswith('.html')]==[ROLLBACK]
        assert 'tests/current-preview.json' in reads
        assert PREVIEW['referencePath'] not in reads and PREVIEW['nativePath'] not in reads
        assert HASH((parent/OUTPUT).read_bytes())==DIGEST
        receipt=json.loads((parent/OUTPUT).with_name('receipt.json').read_bytes())
        assert receipt==expected and receipt['sha256']==DIGEST
        assert receipt['milestone']==CURRENT['milestone'] and receipt['bytes']==CURRENT['bytes']
        assert receipt['isolation']['htmlInputs']==0 and receipt['isolation']['readOnly']
        assert set(receipt['inputs'])|set(receipt['tooling']) <= set(reads)
        assert all(p.startswith(('src/native/','src/consolidation/')) or p in receipt['tooling']
                   or p in (ROLLBACK,'package.json') for p in reads),reads
        # Repeat the exact child invocation on the exported source snapshot,
        # with every directory watched before Node loads its first module.
        script="import {stageSources} from './"+BUILD+"'; stageSources(process.argv[1]);"
        subprocess.run(['node','--input-type=module','-e',script,str(stage),'--preview'],cwd=parent,check=True)
        assert not any(stage.rglob('*.html'))
        assert not any(stage.rglob('*.py'))
        assert not any(stage.rglob('*.patch'))
        assert len([p for p in stage.rglob('*') if p.is_file()])==receipt['isolation']['staged']
        child=['node','--permission','--allow-fs-read='+str(stage),'--expose-internals',COMPILER,'--editor']
        used,raw=observe(stage,child,temp)
        replay=json.loads(raw)
        assert replay['html'].encode()==(parent/OUTPUT).read_bytes()
        assert replay['receipt']['inputs']==receipt['inputs'] and replay['receipt']['native']==receipt['native']
        allowed=set(receipt['inputs'])|set(receipt['tooling'])
        assert set(used)<=allowed and set(receipt['inputs'])<=set(used),(set(used)-allowed,allowed-set(used))
        assert not any(k.endswith(('.html','.py','.patch')) for k in used)
        for k in used:
            assert HASH((stage/k).read_bytes())=={**receipt['tooling'],**receipt['inputs']}[k]
        return dict(passed=True,candidate=DIGEST,parent=reads,compiler=used,rollback=ROLLBACK,
                    staged=receipt['isolation']['staged'],method='Linux inotify IN_ACCESS, clean build and separate restricted compiler replay')


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('source',type=Path)
    p.add_argument('evidence',type=Path)
    a=p.parse_args()
    if not __debug__: p.error('Python assertions required')
    data=audit(a.source,json.loads((a.evidence/'receipt.json').read_bytes()))
    with (a.evidence/'reads.json').open('x') as out:
        json.dump(data,out,indent=2)
        out.write('\n')
    print('PASS',len(data['parent']),'outer inputs including rollback,',len(data['compiler']),'compiler reads and zero HTML source inputs')
