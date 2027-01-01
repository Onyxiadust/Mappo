// studio · ground · nwMountEarth
import {
  canvas, frame, make, nature, paint, releaseFrames,
} from "mappo:context";
import {
  countryCoverage, countryHelp, readCountry, syncCountry,
} from "../ground/coverage.js";
import {
  showVerge, syncStudioVerge, vergeDensity, vergeHelp,
} from "../ground/settings.js";

export const groundControls=(()=>{
 const vergeLabel=make(nature.panel,'label',null,'Ground detail ');
 const amount=make(vergeLabel,'output'),verge=make(vergeLabel,'input','earth-verge');
 verge.type='range';verge.min=0;verge.max=100;verge.step=1;verge.title=vergeHelp;
 verge.setAttribute('aria-label','Ground detail');syncStudioVerge=()=>showVerge(verge,amount);syncStudioVerge();
 let vergeTimer;
 verge.oninput=()=>{
  vergeDensity=verge.valueAsNumber;showVerge(verge,amount);
  const other=canvas.ownerDocument.getElementById('nw-display-verge');
  if(other){other.value=vergeDensity;other.oninput()}
  releaseFrames();clearTimeout(vergeTimer);vergeTimer=setTimeout(()=>paint(),80);
 };
 const coverLabel=make(nature.panel,'label',null,'Ground coverage ');
 const surfaceOutput=make(coverLabel,'output'),surfaceSlider=make(coverLabel,'input','earth-coverage');
 surfaceSlider.type='range';surfaceSlider.min=0;surfaceSlider.max=100;surfaceSlider.step=1;surfaceSlider.title=countryHelp;
 surfaceSlider.setAttribute('aria-label','Ground coverage');
 syncCountry=()=>readCountry(surfaceSlider,surfaceOutput);syncCountry();
 let coverFrame;
 surfaceSlider.oninput=()=>{
  countryCoverage=surfaceSlider.valueAsNumber;syncCountry();
  releaseFrames();clearTimeout(coverFrame);coverFrame=setTimeout(()=>{if(frame.isConnected&&!frame.hidden)paint()},80);
 };
 return {verge,surfaceSlider};
})();
