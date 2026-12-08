// Seven two-ink spot illustrations, drawn on the same isometric grid.
const printColors = Array(7).fill('#222');
const paperColors = Array(7).fill('#ddd');
const prints = printColors.map((ink,index)=>{
  const canvas=document.createElement('canvas');
  canvas.width=300; canvas.height=160;
  const g=canvas.getContext('2d');
  g.scale(2,2);
  g.lineJoin='round';g.lineCap='round';
  function line(points,width=1.6){
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=ink;g.lineWidth=width;g.stroke();
  }
  function face(points,fill){
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=ink;g.lineWidth=1.4;g.stroke();
  }
  function oval(x,y,rx,ry,fill=paperColors[index]){
    g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();g.strokeStyle=ink;g.lineWidth=1.5;g.stroke();
  }
  const pale=paperColors[index], light='#fafafa';
  function block(x,y,w,d,h){
    const dx=d*.85,dy=d*.42;
    face([[x,y],[x+w,y+w*.16],[x+w,y+w*.16+h],[x,y+h]],pale);
    face([[x+w,y+w*.16],[x+w+dx,y+w*.16-dy],[x+w+dx,y+w*.16+h-dy],[x+w,y+w*.16+h]],ink);
    face([[x,y],[x+dx,y-dy],[x+dx+w,y-dy+w*.16],[x+w,y+w*.16]],light);
  }
  if(index===0){ // Radio telescope, with a cross-braced mount.
    block(41,63,52,15,4);
    face([[58,61],[74,28],[89,65]],pale);
    line([[61,56],[81,49],[69,43],[85,59],[61,56]]);
    g.save();g.translate(73,24);g.rotate(-.43);
    g.beginPath();g.moveTo(-34,0);g.quadraticCurveTo(0,39,34,0);g.fillStyle=ink;g.fill();
    oval(0,0,34,8,light);line([[-30,0],[1,-15],[29,0]],1.3);line([[1,-15],[1,1]]);g.restore();
  }else if(index===1){ // Contracts filed upright in a document tray.
    for(let i=0;i<3;i++){const x=46+i*9,y=14-i*3;
      face([[x,y],[x+48,y+7],[x+42,y+55],[x-6,y+48]],light);
      for(let j=0;j<4;j++)line([[x+7,y+15+j*6],[x+35,y+19+j*6]],1);}
    block(36,56,66,12,10);
  }else if(index===2){ // Louvered compute cabinets.
    for(let i=0;i<3;i++){const x=27+i*27,y=23-i*4;
      block(x,y,22,17,42);
      for(let j=0;j<6;j++)line([[x+3,y+6+j*5],[x+18,y+8+j*5]],2);}
  }else if(index===3){ // Alignment test on a bench oscilloscope.
    block(31,20,73,17,42);
    face([[38,27],[82,34],[82,57],[38,50]],ink);
    g.save();g.strokeStyle=light;g.lineWidth=1.5;g.beginPath();for(let x=0;x<40;x++){let y=39+x*.16+6*Math.sin(x*.31);if(x===0)g.moveTo(40+x,y);else g.lineTo(40+x,y)}g.stroke();g.restore();
    oval(94,39,4,4);oval(94,52,4,4);
  }else if(index===4){ // Disk platters, alternating solids and gaps.
    for(let y=53;y>=22;y-=10){face([[40,y],[109,y],[109,y+6],[40,y+6]],ink);
      oval(74.5,y+5,34.5,9,ink);oval(74.5,y,34.5,9,light);oval(74.5,y,7,2.4,pale);}
  }else if(index===5){ // Three piles of capital tokens.
    for(const [x,y,n] of [[43,56,3],[82,45,6],[97,61,3]]){
      for(let j=0;j<n;j++){oval(x,y-j*4+2,18,6,ink);oval(x,y-j*4,18,6,light);}
      oval(x,y-(n-1)*4,9,3,pale);}
  }else{ // A packaged processor and its physical pin rows.
    for(let i=0;i<9;i++){let x=40+i*6;line([[x,48+i],[x-7,54+i],[x-7,57+i]],2);line([[x+16,23+i],[x+22,17+i]],2);}
    block(35,34,58,27,9);block(49,32,32,14,4);
    for(let i=0;i<4;i++){line([[92+i*4,49-i*2],[102+i*4,51-i*2]],2);line([[38+i*4,32-i*2],[29+i*4,30-i*2]],2);}
  }
  return canvas.toDataURL();
});
