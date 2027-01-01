  function pads(x,y,r,j){
   c.save();c.translate(x,y);c.scale(r,r);
   const su=Math.cos(angle)+Math.sin(angle),sv=Math.cos(angle)-Math.sin(angle);
   const leaves=[[-.321,-.178,.168,.42],[-.387,.154,.098,2.43],[.113,-.301,.124,-1.18],[.333,-.029,.152,2.53],[-.139,.23,.162,-1.1],[.18,.296,.108,.755]];
   for(const [u,b,d,a] of leaves)oval(u+.014*su*d*10,b+.017*sv*d*10,d*.99,d*.93,'#13424ab3',null,a);
   for(const [u,b,d,a] of leaves){
    c.save();c.translate(u,b);c.rotate(a);c.scale(d,d*.937);
    c.beginPath();c.moveTo(-.034,0);c.arc(0,0,1,.211,tau-.211);c.closePath();
    finish(d<.15?'#9eaf4c':'#839541','#42532a',.064);
    if(d*r*z>3){
     c.beginPath();c.moveTo(.031,0);c.arc(0,0,.94,.23,tau-.23);c.closePath();
     finish('#e9df6b2b','#e4df813f',.051);
     for(let i=0;i<6;i++){
      const t=tau*(.5+i)/6;line(0,0,.81*Math.cos(t),.81*Math.sin(t),'#e4dd793d',.028);
     }
    }
    c.restore();
   }
   if(j===3){c.restore();return}
   const petal=['#f1a5aa','#fff7df','#ffdc6d'][j],lit=['#ffdfcd','#fffdf0','#fff3ae'][j];
   oval(.013*su,.016*sv,.144,.144,'#28361a66',null);
   for(let n=0;n<2;n++)for(let i=0;i<8;i++){
    const t=tau*(i+n*.5)/8,d=n?.114:.152;
    c.save();c.rotate(t);c.beginPath();c.moveTo(.008,0);
    c.quadraticCurveTo(d*.42,-d*.48,d,0);c.quadraticCurveTo(d*.42,d*.48,.008,0);
    finish(n?lit:petal,'#ae813f9c',.006);c.restore();
   }
   circle(0,0,.042,'#ecab35','#9f662d',.006);
   if(z*r>20)for(let i=0;i<6;i++)circle(Math.cos(i*1.047)*.026,Math.sin(i*1.047)*.026,.007,'#ffed8c',null);
   c.restore();
  }
