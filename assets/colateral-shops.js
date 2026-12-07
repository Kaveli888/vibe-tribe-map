// The CoLateral frontage follows the maker theme of the workshop next door.
export const eastTenants=[
  {id:'patch-bay',name:'Patch Bay',line:'MODULAR SYNTHS   /   ANALOG AUDIO',color:'#28354d',accent:'#f08b55',z:-20,door:4.4,display:'Analog instruments',portal:[.35,.55,.8,1.05,1.25,1.05,.8,.55,.35]},
  {id:'lumen-works',name:'Lumen Works',line:'LIGHTING DESIGN   /   LAMP STUDIO',color:'#235c60',accent:'#f1c17e',z:-5,door:-4.5,display:'The pendant series',portal:[1.25,.4,1.25,.4,1.25,.4,1.25]},
  {id:'kiln-room',name:'Kiln Room',line:'STONEWARE   /   POTTERY STUDIO',color:'#944c36',accent:'#ffe0a5',z:10,door:4.1,display:'Wheel-thrown forms',portal:[.6,.7,.83,.92,1,.92,.83,.7,.6]},
  {id:'dial-house',name:'Dial House',line:'CLOCKMAKERS   /   PRECISION REPAIR',color:'#384b42',accent:'#dcb778',z:25,door:-4.25,display:'Mechanical collection',portal:[1.17,.91,.65,.65,.65,.91,1.17]}
];

export function dressEastShop(shop,{board,post,lens,oval,face,graphic,mid,brass,teak,light}){
  const ink='#273239',ivory='#fff0cd', glaze=['#4b8182','#d29c72','#eee1cd','#a9614a'];
  const door=shop.door;
  if(shop.id==='patch-bay'){
    for(const offset of [-1.4,1.4])for(let j=0;j<7;j++)
      board(j<4?'#86be97':shop.accent,door+offset,.84+j*.23,.16,.19,.12,.08);
    const rack=graphic(600,220,c=>{
      c.fillStyle='#243237';c.fillRect(0,0,600,220);
      for(let i=0;i<6;i++){
        const x=i*100;c.strokeStyle='#a39579';c.strokeRect(x+2,2,95,216);
        c.fillStyle=ivory;c.font='bold 15px monospace';c.fillText(['VCO','FILTER','ENV','CLOCK','LFO','MIX'][i],x+7,25);
        for(let j=0;j<3;j++){c.fillStyle=['#c4d6bc','#e2a365','#d3cbc2'][j];c.fillRect(x+9,45+j*52,18+j*12,5)}
        c.strokeStyle=i%2?'#f89468':'#86d0c3';c.lineWidth=4;c.beginPath();c.moveTo(x+17,175);c.bezierCurveTo(x+20,215,x+83,224,x+76,139);c.stroke();
      }
    });
    function synth(u,y,v,s){
      board(teak,u,y+.41*s,v,1.54*s,.82*s,.34*s);
      face(rack,u,y+.44*s,v+.18*s,1.40*s,.66*s);
      for(let i=0;i<6;i++)lens(i%2?shop.accent:ivory,u+(i-2.5)*.23*s,y+.51*s,v+.21*s,.053*s,.09*s);
      board(ink,u,y+.055*s,v+.24*s,1.58*s,.11*s,.42*s);
      for(let i=0;i<12;i++)board(ivory,u+(i-5.5)*.118*s,y+.13*s,v+.30*s,.108*s,.055*s,.24*s);
      for(const i of [1,2,4,5,6,8,9,11])board(ink,u+(i-6)*.118*s,y+.18*s,v+.23*s,.064*s,.05*s,.14*s);
    }
    for(let i=-1;i<=1;i++)synth(mid+i*1.77,1.14,-1.1,i===0?1.25:.88);
    for(let i=-2;i<=2;i++)synth(i*2.34,1.18,-4.23,1.12);
    for(let i=-2;i<=2;i++){board(ink,i*2.35,2.73,-4.27,2.1,.9,.28);face(rack,i*2.35,2.73,-4.12,2.02,.84)}
  }else if(shop.id==='lumen-works'){
    for(const offset of [-1.46,1.46]){
      board(brass,door+offset,2.33,.18,.27,.48,.26);
      oval(light,door+offset,2.57,.35,.20,.27,.20);
    }
    function lamp(u,y,v,s,shade){
      post(brass,u,y+.055*s,v,.30*s,.11*s);post(brass,u,y+.48*s,v,.038*s,.86*s);
      oval(shade,u,y+1.05*s,v,.40*s,.32*s,.40*s);post(light,u,y+.96*s,v,.38*s,.08*s);
    }
    for(let i=-2;i<=2;i++)lamp(mid+i*1.03,1.13,-1.03,1.28-Math.abs(i)*.20,[ivory,'#e2a56a','#9bbca8'][Math.abs(i)]);
    for(let i=-3;i<=3;i++){
      const u=i*1.65,drop=.46+(i+3)%3*.26;
      post(brass,u,3.89-drop/2,-3.76,.028,drop);
      oval(i%2?'#cb8a58':'#497774',u,3.78-drop,-3.76,.46,.24,.46);
      oval(light,u,3.64-drop,-3.76,.37,.14,.37);
      lamp(u,1.17,-4.17,.76,ivory);
    }
  }else if(shop.id==='kiln-room'){
    for(let j=0;j<12;j++){
      const angle=(j+.5)*Math.PI/12;
      oval(j%2?'#b77855':'#c58b67',door+1.39*Math.cos(angle),2.47+.58*Math.sin(angle),.18,.205,.17,.16);
    }
    function vessel(u,y,v,s,i){
      const mat=glaze[i%4],wide=i%2===0?.37:.26;
      post(mat,u,y+.055*s,v,.18*s,.11*s);
      oval(mat,u,y+.41*s,v,wide*s,.40*s,wide*s);
      post(mat,u,y+.75*s,v,.15*s,.23*s);post(mat,u,y+.875*s,v,.18*s,.055*s);
      post('#55423a',u,y+.906*s,v,.128*s,.008*s);
    }
    for(let i=0;i<5;i++)vessel(mid+(i-2)*1.03,1.14,-1.03,[.87,1.18,1.54,1.02,.80][i],i);
    for(const [row,y] of [1.17,2.27].entries())for(let i=0;i<10;i++)vessel((i-4.5)*1.13,y,-4.16,.78+((row+i)%3)*.21,i+row);
  }else{
    const faces=[ivory,'#23424c','#f2c888'].map((bg,i)=>graphic(320,320,c=>{
      c.translate(160,160);c.fillStyle=bg;c.beginPath();c.arc(0,0,156,0,Math.PI*2);c.fill();
      c.strokeStyle=i===1?ivory:ink;
      for(let j=0;j<60;j++){c.save();c.rotate(j*Math.PI/30);c.lineWidth=j%5?2:6;c.beginPath();c.moveTo(0,-140);c.lineTo(0,j%5?-134:-119);c.stroke();c.restore()}
      c.lineCap='round';for(const [a,length,w] of [[-.92+i*.29,72,10],[.98+i*.27,101,6]]){
        c.save();c.rotate(a);c.lineWidth=w;c.beginPath();c.moveTo(0,9);c.lineTo(0,-length);c.stroke();c.restore();
      }
    }));
    for(const mat of faces)mat.alphaTest=.4;
    const lintel=door+1.55;
    board(brass,lintel,2.65,.30,.08,.90,.37);
    lens(brass,lintel,2.49,.54,.43,.19);
    face(faces[0],lintel,2.49,.65,.80,.80);
    function clock(u,y,v,s,i){
      board(teak,u,y+.10*s,v,.82*s,.20*s,.43*s);
      lens(brass,u,y+.63*s,v,.56*s,.31*s);
      face(faces[i%3],u,y+.63*s,v+.17*s,1.04*s,1.04*s);
    }
    for(let i=-1;i<=1;i++)clock(mid+i*1.62,1.14,-1.02,i===0?1.38:1,i+1);
    for(let i=-2;i<=2;i++)clock(i*2.4,2.27,-4.20,1.12,i+2);
    for(let i=-3;i<=3;i++)clock(i*1.55,1.17,-4.17,.75,i+3);
  }
}
