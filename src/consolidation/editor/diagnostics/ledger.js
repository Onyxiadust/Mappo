// Keep the engine's existing observer, work accounting and return value intact.
// Workers and detached hosts have no editor recorder.
import {accelerationClock,nwAccelerationOriginalnwLedgerMeasure} from 'mappo:native';

export function nwLedgerMeasure(m,kind,run,...args){
 const watch=nwLedgerMeasure.watch;
 const token=watch?.begin(kind);
 try{return accelerationClock(kind,m,()=>nwAccelerationOriginalnwLedgerMeasure(m,kind,run,...args));}
 finally{if(token)watch.end(token);}
}
