// Second native Node reporter: retain TAP on stdout, record structured summaries.
import {basename} from 'node:path';

export default async function* timingReporter(source) {
  // Keep the native case durations on the shard summary. Nested cases
  // overlap their parents. Never add them to file or job elapsed time.
  const cases=[];
  for await (const event of source) {
    if(event.type==='test:pass'||event.type==='test:fail'){
      const {file,line,column,nesting,name,details,skip,todo}=event.data;
      if(details?.type==='test'&&typeof file==='string'&&Number.isFinite(details.duration_ms)){
        cases.push({file:basename(file),line,column,nesting,name,ms:details.duration_ms,
          outcome:skip?'skip':todo?'todo':event.type==='test:pass'?'pass':'fail'});
      }
    }
    if(event.type!=='test:summary') continue;
    const {file,duration_ms,counts,success}=event.data;
    yield JSON.stringify({file:file??null,duration_ms,counts,success,...(file==null?{cases}:{})})+'\n';
  }
}
