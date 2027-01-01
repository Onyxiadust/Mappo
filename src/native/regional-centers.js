// Road lengths in the accepted network determine which town actually
// serves a smaller settlement. Never route through a planning chord.
function link(graph,a,b,length){
 for(const [i,j] of [[a,b],[b,a]]){
  if(!graph.has(i))graph.set(i,[]);
  graph.get(i).push({j,length});
 }
}

function search(graph,sources,stop,limit=Infinity){
 const dist=new Map(),owner=new Map(),heap=[];
 function offer(i,d,hub){
  if(d>limit||d>=(dist.get(i)??Infinity))return;
  dist.set(i,d);owner.set(i,hub);
  let k=heap.length;
  while(k&&heap[(k-1)>>1].d>d){heap[k]=heap[(k-1)>>1];k=(k-1)>>1;}
  heap[k]={i,d};
 }
 for(const [i,hub] of sources)offer(i,0,hub);
 while(heap.length){
  const {i,d}=heap[0],tail=heap.pop();
  if(i===stop)break;
  if(heap.length){
   let k=0;
   while(k*2+1<heap.length){
    let n=k*2+1;
    if(n+1<heap.length&&heap[n+1].d<heap[n].d)n++;
    if(heap[n].d>=tail.d)break;
    heap[k]=heap[n];k=n;
   }
   heap[k]=tail;
  }
  if(d!==dist.get(i))continue;
  for(const {j,length} of graph.get(i)??[])offer(j,d+length,owner.get(i));
 }
 return {dist,owner};
}

// Spend an extra corridor only when the detour costs more than twice
// the proposed route, including the existing bridge and climb penalties.
// Compare on the shared cell graph, so shared trunks aren't charged twice.
export function nwKingdomLinks(centers,accepted,alternatives,density=0){
 if(density===-100)return [];
 const graph=new Map(),used=new Set(),extra=[];
 function add(route){
  for(const e of route.path)if(!used.has(e)){
   used.add(e);link(graph,e.i,e.j,e.cost);
  }
 }
 accepted.forEach(add);
 for(const r of alternatives){
  const a=centers[r.from-1].i,b=centers[r.to-1].i;
  if(search(graph,[[a,a]],b,(2-density/100)*r.cost).dist.has(b))continue;
  add(r);extra.push(r);
 }
 return extra;
}

export function nwKingdomCenters(centers,streets,grid,group){
 const graph=new Map();
 for(const e of streets){
  const line=[grid.sites[e.i],...e.bends,grid.sites[e.j]];
  let metres=0;
  for(let k=1;k<line.length;k++){
   const a=line[k-1],b=line[k];
   metres+=Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2);
  }
  link(graph,e.i,e.j,metres);
 }
 const groups=new Map();
 for(const c of centers){
  const key=group[c.id];
  if(!groups.has(key))groups.set(key,[]);
  const area=Math.abs(c.outer.reduce((v,a,i)=>{
   const b=c.outer[(i+1)%c.outer.length];return v+a.x*b.y-a.y*b.x;
  },0))/2;
  const gates=graph.get(c.i)?.length??0;
  groups.get(key).push({...c,area,gates,influence:area*(1+Math.log2(1+gates))});
 }
 const hubs=[],rows=[];
 const largest=[...groups.values()].sort((a,b)=>b.length-a.length)[0];
 for(const [key,members] of groups){
  members.sort((a,b)=>b.influence-a.influence||a.id-b.id);
  const lead=members[0],markets=new Set();
  const mean=members.reduce((v,c)=>v+c.influence,0)/members.length;
  for(const c of members){
   const capital=members===largest&&c===lead&&members.length>1;
   // A large neighbor within the same market catchment is still a
   // satellite. A ridge or river detour can justify its own market.
   const hub=c===lead||c.influence>mean&&
    ![...search(graph,[[c.i,c]],undefined,3*c.width).dist.keys()].some(i=>markets.has(i));
   if(hub)markets.add(c.i);
   const close=c.walk!==null&&c.walk<=c.reach+grid.size;
   const purpose=c.gates>=3?'Crossroads':close?'Waterfront':c.height>0?'Highland':
    hub&&members.length>1?'Market':'Farming';
   const role=members.length===1?(centers.length===1?'Independent town':'Isolated settlement'):
    capital?'Capital':hub?'Market town':c.influence>mean?'Town':c.influence>=mean/4?'Village':'Hamlet';
   const row={...c,role,hub,town:c.influence>mean,purpose,component:key};
   if(hub)hubs.push([c.i,row]);
   rows.push(row);
  }
 }
 const {dist,owner}=search(graph,hubs);
 return rows.sort((a,b)=>a.id-b.id).map(c=>{
  const town=owner.get(c.i);
  if(!town||town.component!==c.component)throw Error('Regional road graph disagrees with settlement links.');
  const distance=Math.round(dist.get(c.i));
  const satellite=!c.hub&&distance<=2*(town.width+c.width);
  return {...c,servedBy:town.id,distance,satellite,role:satellite?'Satellite '+c.role.toLowerCase():c.role};
 });
}
