// navigation · wheel


export function nwWheelCadence(){
 let previous=-Infinity,interval=0,until=0;
 return {
  record(now){
   const gap=now-previous;
   previous=now;
   interval=gap>600||gap<0?0:Math.max(gap,interval*.75);
   until=interval>150?now+Math.min(600,interval*2):0;
  },
  deadline(){return until}
 };
}
