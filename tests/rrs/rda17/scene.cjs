const fs=require('fs'),assert=require('node:assert/strict'),{createCanvas,Path2D,DOMMatrix,ImageData,Canvas}=require('@napi-rs/canvas')
Object.assign(globalThis,{Path2D,DOMMatrix,ImageData,OffscreenCanvas:Canvas,document:{createElement:()=>createCanvas(1,1)}})
const file='Wayfarers-RDA-17.mappo.json'
const shots=[['country',-55,-79,19],['fork',0,5,25],['rest',-20.6,26.4,36],['village',100,55,21]]
const details=[['country',-29,-62.9,95],['fork',-.2,9.3,126],['rest',-19.1,26.6,85],['village',97,55,49]]
const finishView=[-49.75,-73.62,58]
function open(html,bytes=new Uint8Array(fs.readFileSync(file))){
 const source=fs.readFileSync(html,'utf8').split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0]
 const api=new Function(source+';return {roadsideStops:typeof roadsideStops==="function"?roadsideStops:null,nwDrawWaterScene,nwValidateCanvas,nwEmptyCanvas,livingBanks:typeof livingBanks==="function"?livingBanks:null,nwCreateEditorHost,nwPngScene,nwRenderPresentation,nwComposePresentation,yardModel,nwScatterPresentation,freeYard,yardUpdate,validateDecorations,decoratedWorld,placementTags,lifeSizes,nwDrawStudioScene,coverage:n=>countryCoverage=n,detail:n=>vergeDensity=n}')()
 const host=api.nwCreateEditorHost();host.open(bytes)
 const scene=()=>api.nwPngScene(host.view())
 const get=(s=scene())=>api.yardModel(s.plan,s.project,s.scatter,api.nwScatterPresentation(s.scatter,s.project,s.palette).instances,s.appearance)
 const s=scene()
 api.coverage(s.appearance.groundCoverage??75);api.detail(s.appearance.groundDetail??100)
 const data=get(s),rows=data.lots.get(api.freeYard).rows
 function render(x,y,zoom,w=1170,h=780){const c=createCanvas(w,h);c.ownerDocument=document;api.nwRenderPresentation(c.getContext('2d'),api.nwComposePresentation(s,{width:w,height:h,camera:{x,y,zoom}}));return c}
 return {api,host,scene,get,s,data,rows,render}
}
module.exports={open,fs,assert,shots,details,finishView,createCanvas,file}
