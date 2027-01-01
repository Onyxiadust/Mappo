const fs=require('fs'),assert=require('node:assert/strict'),{createCanvas,Path2D,DOMMatrix,ImageData,Canvas}=require('@napi-rs/canvas')
Object.assign(globalThis,{Path2D,DOMMatrix,ImageData,OffscreenCanvas:Canvas,document:{createElement:()=>createCanvas(1,1)}})
const file='Living-Shores-RDA-16.mappo.json'
const shots=[['lake',-72,20,18],['river',-6.5,18,20],['marsh',-68,-57,18],['coast',56,-9,25]]
function open(html,bytes=new Uint8Array(fs.readFileSync(file))){
 const source=fs.readFileSync(html,'utf8').split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0]
 const api=new Function(source+';return {nwDrawWaterScene,nwValidateCanvas,nwEmptyCanvas,livingBanks:typeof livingBanks==="function"?livingBanks:null,nwCreateEditorHost,nwPngScene,nwRenderPresentation,nwComposePresentation,yardModel,nwScatterPresentation,freeYard,yardUpdate,validateDecorations,decoratedWorld,placementTags,lifeSizes,nwDrawStudioScene,coverage:n=>countryCoverage=n,detail:n=>vergeDensity=n}')()
 const host=api.nwCreateEditorHost();host.open(bytes)
 const scene=()=>api.nwPngScene(host.view())
 const get=(s=scene())=>api.yardModel(s.plan,s.project,s.scatter,api.nwScatterPresentation(s.scatter,s.project,s.palette).instances,s.appearance)
 const s=scene()
 api.coverage(s.appearance.groundCoverage??75);api.detail(s.appearance.groundDetail??100)
 const data=get(s),rows=data.lots.get(api.freeYard).rows
 function render(x,y,zoom,w=1170,h=780){const c=createCanvas(w,h);c.ownerDocument=document;api.nwRenderPresentation(c.getContext('2d'),api.nwComposePresentation(s,{width:w,height:h,camera:{x,y,zoom}}));return c}
 return {api,host,scene,get,s,data,rows,render}
}
module.exports={open,fs,assert,shots,createCanvas,file}
