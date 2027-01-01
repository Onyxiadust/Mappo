// ground · settings


export const vergeSizes={bedrock:2.58,rockfall:2.22,tuft:.75,pebbles:1.22,wildflowers:.83,forksign:1.07,dunegrass:.96,stump:1.85,denhole:1.62,windfall:2.6,antlers:1.72,ribs:1.53,firepit:2.36,bedbundle:1.54,lostpack:1.42,logseat:1.48,outcrop:2.41,grit:2.22,rubble:1.82,fern:1.14,mushrooms:1,leaflitter:1.32};

export let vergeDensity=100,syncStudioVerge=()=>{};

export const vergeHelp='Adjusts small flowers, reeds, leaves, gravel and other ground details. Each object gets a different amount. Individual slider overrides stay fixed.';

export function showVerge(input,output){
 input.value=vergeDensity;
 const label=vergeDensity?vergeDensity+'%':'Off';
 output.textContent=label;input.setAttribute('aria-valuetext',label);
}
