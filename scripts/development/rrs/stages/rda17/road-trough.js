   if(v===1){
    // Timber trough. Keep the same footprint as existing stone troughs.
    box(-1.19,-.46,2.38,.95,'#825532');
    box(-1.13,-.423,2.26,.831,'#634226');
    box(-1.044,-.344,2.088,.666,'#396768');
    box(-.995,-.257,1.983,.56,'#5e9991',null,.022);
    for(const side of [-1,1]){
     const y=side===1?.323:-.469;
     box(-1.169,y,2.338,.138,'#bc894c',ink,.012);
     line(-1.122,y+.028,1.118,y+.028,'#eac079',.026);
     box(side*1.122-.078,-.44,.156,.88,'#a36d37',ink,.013);
     line(side*1.122-.049,-.42,side*1.122-.049,.39,'#dcb474',.027);
     if(z>11)for(const x of [-1.077,1.077]){
      box(x-.089,y-.014,.178,.17,'#ad9b81','#593c2a',.016);
      circle(x,y+.068,.038,'#625441',null);circle(x-.012,y+.055,.018,'#f7e1b2',null);
     }
    }
    for(const [x,y,w] of [[-.896,.078,.57],[-.24,-.062,.8],[.509,.147,.324]]){
     c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+w*.33,y-.115,x+w*.6,y+.077,x+w,y-.049);
     c.bezierCurveTo(x+w*.6,y+.14,x+w*.28,y-.052,x,y);finish('#c2ece0',null);
    }
    return;
   }
