// travel · pose


export const nwTravelSheets=new WeakMap();

export function nwTravelPose(image,{camera,width,height}){
 const scale=camera.zoom/image.camera.zoom;
 const x=(image.w-width/scale)/2+(camera.x-image.camera.x)*image.camera.zoom;
 const y=(image.h-height/scale)/2+(image.camera.y-camera.y)*image.camera.zoom;
 return {image,x,y,scale};
}

export function nwTravelCopy(c,{image,x,y,scale}){
 c.drawImage(image.surface,-x*scale,-y*scale,image.w*scale,image.h*scale);
}
