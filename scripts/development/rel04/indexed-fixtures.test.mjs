// Rerun the unmodified REL-02 fixture suite with the spatial selector.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
const target=new URL('../rel02/ground.test.mjs',import.meta.url);
const hooks=registerHooks({load(url,context,next){
 const result=next(url,context);
 if(url!==target.href)return result;
 const source=Buffer.from(result.source).toString();
 const marker="import {prepare} from './ground.mjs';";
 assert.equal(source.split(marker).length,2);
 return {...result,source:source.replace(marker,"import {indexedMesh as prepare} from '../rel04/velocity.mjs';")};
}});
try{await import(target.href);}finally{hooks.deregister();}
