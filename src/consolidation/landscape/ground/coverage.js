// ground · coverage


export const countryDefault=75;

export let countryCoverage=countryDefault,syncCountry=()=>{};

export const countryHelp='Blends grass, woodland, rock, wet banks and worn ground around roads and homes. Off restores the original ground. Objects stay in place.';

export function readCountry(input,out){
 input.value=countryCoverage;
 out.textContent=countryCoverage?countryCoverage+'%':'Off';
 input.setAttribute('aria-valuetext',out.textContent);
}
