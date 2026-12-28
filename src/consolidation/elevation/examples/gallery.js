import {nwSampleWorlds} from "./catalogue.js";

// Keep bundled archives compressed until a map is actually chosen. Only the
// editor owns the replacement decision, including dirty and pending work.
export function nwSampleGallery(doc,{highPassProject,allowPaint,begin,open}){
 const win=doc.defaultView,get=id=>doc.getElementById('nw-'+id);
 let dialog,serial=0;
 function create(){
  const make=(tag,parent,text)=>{
   const node=doc.createElement(tag);
   if(text)node.textContent=text;
   parent.append(node);return node;
  };
  const panel=make('dialog',doc.body);
  panel.id='nw-samples';panel.setAttribute('aria-labelledby','nw-samples-title');
  make('style',panel,`
   #nw-samples{box-sizing:border-box;width:min(780px,95vw);max-height:92dvh;padding:clamp(14px,2.7vw,26px);border:1px solid #bec6b7;border-radius:16px;background:#faf8ef;color:#193f37;box-shadow:0 18px 80px #112e2944;overflow:auto;overscroll-behavior:contain}
   #nw-samples::backdrop{background:#0b2b286e}
   #nw-samples h2{font:bold 26px Georgia,serif;margin:2px 38px 5px 0;color:inherit;letter-spacing:normal;text-transform:none}
   #nw-samples p{margin:0 35px 16px 0;font-size:14px;color:#495d51}
   #nw-samples button{cursor:pointer;color:inherit;background:#fffef9;border:1px solid #ced3c5;border-radius:10px;padding:0;overflow:hidden;text-align:left;font-size:14px}
   #nw-samples button:is(:hover,:focus-visible){border-color:#166653;background:#eaf3e9;box-shadow:0 0 0 2px #166653}
   #nw-samples>button{position:absolute;top:16px;right:16px;width:34px;height:34px;font-size:23px;text-align:center}
   #nw-samples section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
   #nw-samples section img{display:block;width:100%;aspect-ratio:2.304;object-fit:cover}
   #nw-samples section strong{display:block;font:bold 19px Georgia,serif;margin:11px 13px 4px}
   #nw-samples section span{display:block;margin:0 13px 13px;color:#495d51;line-height:1.4}
   #nw-samples section button:last-child{grid-column:1/-1;justify-self:start;padding:8px 13px;font-weight:600}
   #nw-samples output{display:block;font-size:14px;font-weight:bold;margin-top:8px}
   #nw-samples output:empty{margin:0}
   @media(max-width:640px){#nw-samples section{grid-template-columns:1fr}}
  `);
  const close=make('button',panel,'×');
  close.type='button';close.setAttribute('aria-label','Close sample worlds');
  close.onclick=()=>panel.close();
  make('h2',panel,'Sample worlds').id='nw-samples-title';
  make('p',panel,'Open a fresh copy to edit and save as your own.');
  const grid=make('section',panel),notice=make('output',panel);
  panel.addEventListener('keydown',e=>e.stopPropagation());
  panel.addEventListener('close',()=>{serial++;grid.inert=false;notice.textContent='';});
  async function choose(sample){
   if(grid.inert)return;
   const request=begin();
   if(!request){panel.close();return;}
   const ticket=++serial;
   grid.inert=true;notice.textContent='Opening '+sample.name+'…';
   try{
    await allowPaint();
    if(!panel.open||ticket!==serial)return;
    let bytes=Uint8Array.from(atob(sample.archive),c=>c.charCodeAt(0));
    if(!sample.startup){
     const stream=new win.Blob([bytes]).stream().pipeThrough(new win.DecompressionStream('gzip'));
     bytes=new Uint8Array(await new win.Response(stream).arrayBuffer());
     if(bytes.length!==sample.bytes)throw new Error('Incomplete sample');
    }
    if(!panel.open||ticket!==serial)return;
    if(!request.current()){notice.textContent='Opening stopped. Choose a map again.';return;}
    panel.close();open(request,sample,bytes);
   }catch{
    if(panel.open&&ticket===serial)notice.textContent='Could not read this sample. Use File → Open map with the Examples folder.';
   }finally{if(ticket===serial)grid.inert=false;}
  }
  for(const sample of nwSampleWorlds()){
   const card=make('button',grid);card.type='button';
   const image=make('img',card);image.alt='';image.src=sample.thumbnail;
   make('strong',card,sample.name);make('span',card,sample.description);
   card.onclick=()=>choose(sample);
  }
  const home=make('button',grid,'Reopen High Pass');home.type='button';
  home.onclick=()=>choose({name:'High Pass',startup:true,archive:highPassProject});
  return panel;
 }
 get('file-samples').onclick=()=>{
  get('file-panel').hidePopover();get('file').focus();
  dialog??=create();dialog.showModal();dialog.scrollTop=0;
 };
}
