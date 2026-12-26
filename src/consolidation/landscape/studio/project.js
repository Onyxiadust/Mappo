// studio · project


export const studioRoadProjects=new WeakMap();

export function r17StudioProject(scene){
 if(!scene.bytes)return null;
 let project=studioRoadProjects.get(scene);
 if(!project){project=JSON.parse(new TextDecoder().decode(scene.bytes)).project;studioRoadProjects.set(scene,project)}
 return project;
}
