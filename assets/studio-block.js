import * as T from '/three/three.module.js';

import {eastTenants,dressEastShop} from './colateral-shops.js';

const westTenants=[
  {id:'tea-garden',name:'Tea Garden',line:'LOOSE LEAF  /  TASTING BAR',color:'#234d43',accent:'#ceb273',z:-21,door:-4.5},
  {id:'camera-works',name:'Camera Works',line:'OPTICS   •   FILM   •   REPAIR',color:'#24384a',accent:'#ef9b50',z:-6,door:4.4},
  {id:'city-books',name:'City Books',line:'INDEPENDENT BOOKSELLERS',color:'#873f39',accent:'#efd2a3',z:9,door:-4.5},
  {id:'edition-house',name:'Edition House',line:'PRINT STUDIO   /   GALLERY',color:'#395378',accent:'#f2bd86',z:24,door:3.65}
];

// Local u follows the window. Positive v always points out onto the sidewalk.
export function buildStudioBlock({box,shape,canvasMap,teak,stone,brass,skins,roofs,obstacles},side=1){
  const front=-38.4*side,width=14.5,depth=4.65;
  const pane=new T.MeshPhysicalMaterial({color:'#c7e9ed',metalness:.14,roughness:.09,transparent:true,opacity:.16,depthWrite:false});
  const plane=new T.PlaneGeometry(1,1), cylinder=new T.CylinderGeometry(1,1,1,28);
  const sphere=new T.SphereGeometry(1,16,12),leaf=new T.SphereGeometry(1,8,6);
  const light=new T.MeshBasicMaterial({color:'#ffe6ad'});
  const ink='#26323a',cream='#fff0d1';

  function graphic(w,h,draw){
    return new T.MeshBasicMaterial({map:canvasMap(w,h,draw),side:T.DoubleSide});
  }
  const east=side===-1;
  return (east?eastTenants:westTenants).map((shop,index)=>{
    const {z,door,color,accent}=shop, height=[6.3,8.4,7.1,6.9][index];
    function board(mat,u,y,v,w,h,d){box(mat,front+side*v,y,z-side*u,d,h,w)}
    function solid(mat,u,y,v,w,h,d){
      board(mat,u,y,v,w,h,d);
      obstacles.push([front+side*v-d/2,front+side*v+d/2,z-side*u-w/2,z-side*u+w/2]);
    }
    function face(mat,u,y,v,w,h){shape(plane,mat,front+side*v,y,z-side*u,w,h,1,0,side*Math.PI/2)}
    function post(mat,u,y,v,r,h){shape(cylinder,mat,front+side*v,y,z-side*u,r,h,r)}
    function lens(mat,u,y,v,r,d){shape(cylinder,mat,front+side*v,y,z-side*u,r,d,r,0,0,side*Math.PI/2)}
    function oval(mat,u,y,v,w,h,d){shape(sphere,mat,front+side*v,y,z-side*u,d,h,w)}
    const title=graphic(1536,160,c=>{
      c.fillStyle=color;c.fillRect(0,0,1536,160);c.fillStyle=cream;c.textAlign='center';
      c.font=index%2?'bold 82px sans-serif':'bold 88px Georgia';c.fillText(shop.name,768,93);
      c.fillStyle=accent;c.font='22px sans-serif';c.fillText(shop.line,768,137);
      for(const x of [28,1268]){c.fillRect(x,72,240,3);c.fillRect(x+48,81,144,2)}
    });
    const placard=graphic(512,128,c=>{
      c.fillStyle=cream;c.fillRect(0,0,512,128);c.fillStyle=color;c.font='bold 43px Georgia';c.textAlign='center';
      c.fillText(shop.display||['Spring harvest','35 mm collection','Staff picks','Small editions'][index],256,78);
    });
    board(stone,0,.037,-depth/2,width,.074,depth);
    solid(teak,0,1.97,-depth,width,3.94,.18);
    for(const end of [-1,1])solid(color,end*7.16,1.97,-depth/2,.18,3.94,depth);
    board(skins[east?(index+2)%4:index],0,(height+4.08)/2,-depth/2,width,height-4.08,depth);
    board(roofs[index%2?'garden':'utility'],0,height+.09,-depth/2,width+.24,.18,depth+.24);
    board(stone,0,height-.03,-depth/2,width+.18,.19,depth+.21);
    for(const u of [-6.94,-3.48,0,3.48,6.94])board(color,u,(height+4.08)/2,.031,.12,height-4.08,.13);
    board(teak,0,3.99,-depth/2,width+.16,.17,depth+.14);
    board(color,0,3.53,.09,width,.88,.29);
    face(title,0,3.55,.245,width-.24,1.03);
    board(brass,0,3.06,.15,width,.055,.37);

    // Both sides of the recessed portal have jambs. The folded door leaves a clear aisle.
    for(const side of [-1,1]){
      const jamb=door+side*1.22;
      solid(teak,jamb,1.56,-.52,.12,3.12,1.13);
      board(brass,jamb,1.56,.065,.048,3.12,.055);
      const outer=side*7.11,span=Math.abs(outer-jamb),mid=(outer+jamb)/2;
      solid(color,mid,.29,0,span,.58,.19);
      board(stone,mid,.59,0,span,.065,.27);
      board(pane,mid,1.84,0,span,2.46,.042);
      for(let j=1;j<Math.ceil(span/2.65);j++)board(brass,jamb+side*j*span/Math.ceil(span/2.65),1.85,.018,.055,2.49,.079);
    }
    solid(color,door-1.09,1.42,-1.69,.10,2.84,1.17);
    board(brass,door-.995,1.06,-1.88,.09,.45,.06);
    board(stone,door,.04,-.64,2.34,.065,1.39);
    for(const v of [-1.16,-1.01,-.86])board(brass,door,.08,v,2.27,.011,.023);
    board(light,door,3.03,-.65,1.92,.047,.09);
    // Each threshold has a different silhouette at pedestrian height.
    if(east){
      board(color,door,2.99,.45,3.45,.17,1.36);
      shop.portal.forEach((length,j)=>{
        const u=door+(j-(shop.portal.length-1)/2)*.32;
        board(accent,u,3.1,.34+length/2,.13,.12,length);
      });
      for(const u of [-1.35,1.35])board(accent,door+u,1.56,.075,.09,3.02,.12);
    }else if(index===0){
      for(const u of [-1.42,1.42]){post(teak,door+u,1.51,.55,.085,3);oval(cream,door+u,2.55,.71,.18,.32,.18)}
      board(teak,door,3,.45,3.3,.18,1.53);
    }else if(index===1){
      board(ink,door,3.04,.43,3.45,.13,1.22);
      for(const u of [-1.28,1.28])board(light,door+u,1.66,.09,.047,2.54,.045);
    }else if(index===2){
      for(let j=0;j<11;j++){
        const u=door+(j-5)*.31;
        board(j%2?cream:color,u,3.04,.52,.31,.12,1.47);
        board(j%2?cream:color,u,2.89,1.21,.31,.22,.07);
      }
    }else{
      board(accent,door,3.04,.55,3.75,.14,1.34);
      board(color,door+1.59,1.68,.61,.13,2.71,.13);
    }
    const mid=door<0?1.9:-2.05;
    solid(teak,mid,.54,-1.03,5.7,1.08,.94);
    board(accent,mid,1.1,-1.03,5.76,.07,1);
    face(placard,mid,.85,-.545,1.53,.37);
    solid(teak,0,.52,-4.17,12.48,1.04,.71);
    const openBackWall=shop.id==='edition-house'||shop.id==='lumen-works';
    for(const y of (openBackWall?[1.13]:[1.13,2.23]))board(brass,0,y,-4.19,12.52,.075,.73);
    for(const u of [-5.7,0,5.7])board(light,u,3.86,-2.5,.085,.045,3.24);

    if(east){
      dressEastShop(shop,{board,post,lens,oval,face,graphic,mid,brass,teak,light});
    }else if(index===0){
      function pot(u,y,v,s){
        oval('#bb6745',u,y+.27*s,v,.42*s,.31*s,.39*s);
        post(teak,u,y+.58*s,v,.20*s,.075*s);
        oval('#bb6745',u+.39*s,y+.33*s,v,.24*s,.086*s,.085*s);
        oval(brass,u-.36*s,y+.37*s,v,.13*s,.21*s,.068*s);
      }
      for(let j=-2;j<=2;j++)pot(mid+j*1.03,1.14,-1.02,j===0?1.37:.86);
      const tinLabel=graphic(192,112,c=>{
        c.fillStyle=cream;c.fillRect(0,0,192,112);c.fillStyle=color;c.textAlign='center';c.font='bold 28px Georgia';c.fillText('GARDEN',96,49);
        c.font='17px sans-serif';c.fillText('LOOSE LEAF',96,83);
      });
      for(const y of [1.17,2.27])for(let i=0;i<12;i++){
        const u=-5.5+i;post(i%2?accent:'#467768',u,y+.25,-4.12,.24,.5);
        post(brass,u,y+.51,-4.12,.25,.045);face(tinLabel,u,y+.25,-3.876,.29,.18);
      }
      post('#b37953',5.85,.54,-1.31,.48,.93);
      for(let i=0;i<12;i++){
        const a=i*2.4;
        shape(leaf,'#537c46',front-1.31+.25*Math.cos(a),1.27+i*.047,z-5.85+.26*Math.sin(a),.13,.48,.11,.59*Math.sin(a),0,.64*Math.cos(a));
      }
    }else if(index===1){
      function camera(u,y,v,s){
        board(ink,u,y+.28*s,v,.77*s,.55*s,.39*s);
        board('#abb8b7',u,y+.54*s,v,.79*s,.092*s,.41*s);
        board(ink,u-.19*s,y+.64*s,v,.23*s,.16*s,.24*s);
        lens(ink,u+.06*s,y+.28*s,v+.27*s,.23*s,.22*s);
        lens(brass,u+.06*s,y+.28*s,v+.39*s,.21*s,.042*s);
        lens('#355f76',u+.06*s,y+.28*s,v+.42*s,.158*s,.036*s);
      }
      for(let i=-1;i<=1;i++){board(stone,mid+i*1.6,1.24,-1.08,1.21,.23,.71);camera(mid+i*1.6,1.36,-1.02,i===0?1.6:1.05)}
      for(let j=-3;j<=3;j++)camera(j*1.55,2.27,-4.15,.96);
      for(let j=-4;j<=4;j++){post(ink,j*1.22,1.45,-4.12,.21,.55);post(brass,j*1.22,1.65,-4.12,.22,.05)}
    }else{
      const names=index===2?['Night Atlas','City in Bloom','Sun Room','The Crossing']:['Fold','Solstice','Signal','Offset'];
      const colors=['#276f71','#ba6548','#b89352','#485785'];
      const art=names.map((name,i)=>graphic(320,416,c=>{
        c.fillStyle=colors[i];c.fillRect(0,0,320,416);
        c.fillStyle='#f4dba7';c.beginPath();c.arc(76+i*37,130,47+i*5,0,2*Math.PI);c.fill();
        for(let j=0;j<7;j++){
          c.strokeStyle=j%2?'#233b49':'#dfae77';c.lineWidth=8;
          c.beginPath();c.moveTo(-8,240+j*10);c.bezierCurveTo(87,153+j*9,175,283+j*8,328,174+j*8);c.stroke();
        }
        c.fillStyle=cream;c.font='bold 36px Georgia';c.fillText(name,19,361);
        c.font='14px monospace';c.fillText(index===2?'CITY BOOKS PRESS':'SIGNED EDITION  /  25',20,391);
      }));
      if(index===2){
        for(let i=0;i<4;i++){
          const u=mid+(i-1.5)*1.28;
          board(cream,u,1.67,-1.03,.74,1.05,.16);face(art[i],u,1.67,-.937,.74,1.05);
        }
        for(const y of [1.17,2.27])for(let i=0;i<45;i++){
          const h=.64+.17*Math.sin(i*3.7);
          board(colors[i%4],(i-22)*.261,y+h/2,-4.14,.218,h,.45);
          board(accent,(i-22)*.261,y+.17,-3.908,.15,.041,.018);
        }
      }else{
        for(const u of [-4.5,-1.5,1.5,4.5])for(let j=0;j<4;j++){
          board(ink,u,.24+j*.19,-3.802,2.85,.012,.018);
          board(brass,u,.31+j*.19,-3.783,.36,.032,.065);
        }
        for(let i=0;i<4;i++){
          const u=(i-1.5)*2.87;
          board(teak,u,2.35,-4.46,1.95,2.55,.14);
          board(cream,u,2.35,-4.36,1.83,2.43,.07);face(art[i],u,2.35,-4.312,1.53,1.99);
        }
        for(let i=0;i<3;i++){
          const u=mid+(i-1)*1.59;
          board(ink,u,1.86,-1.01,1.13,1.45,.12);
          face(art[(i+2)%4],u,1.86,-.938,1.03,1.35);
        }
      }
    }
    return {...shop,x:front-side*depth/2,z,w:depth,d:width,roofHeight:height+.18};
  });
}
