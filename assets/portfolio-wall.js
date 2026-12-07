import * as THREE from '/three/three.module.js';
import {getRoomHighlights} from './overview-room.js';

// All link rectangles use the same coordinates as the painted sign.
const pixels = {width: 1024, height: 768};
const faceWidth = 7.2;
const faceHeight = faceWidth * pixels.height / pixels.width;
const faceY = .82 + faceHeight / 2;
const faceZ = .26;

function fitText(ctx, value, width) {
  const text = String(value);
  if (ctx.measureText(text).width <= width) return text;
  let end = text.length;
  while (end && ctx.measureText(text.slice(0,end) + '…').width > width) end--;
  return text.slice(0,end) + '…';
}

function textLine(ctx, value, x, y, width, font, ink) {
  ctx.font = font;
  ctx.fillStyle = ink;
  ctx.fillText(fitText(ctx, value, width), x, y);
}

function paintPortfolio(ctx, room) {
  const links = getRoomHighlights(room);
  ctx.fillStyle = '#fbf3e4';
  ctx.fillRect(0,0,pixels.width,pixels.height);
  const enamel = ctx.createLinearGradient(0,0,pixels.width,195);
  enamel.addColorStop(0,'#16392f');
  enamel.addColorStop(1,'#315c48');
  ctx.fillStyle = enamel;
  ctx.fillRect(0,0,pixels.width,250);
  ctx.fillStyle = '#c6a167';
  ctx.fillRect(0,246,pixels.width,4);
  const margin = 48, lineWidth = pixels.width - margin * 2;
  textLine(ctx,room.type || 'Portfolio',margin,61,lineWidth,'600 27px system-ui','#f0d8a9');
  textLine(ctx,room.name,margin,145,lineWidth,'700 65px system-ui','#fff9ee');
  const byline = [room.owner,room.creatorHandle !== room.owner && room.creatorHandle].filter(Boolean).join('  ·  ');
  textLine(ctx,byline,margin,208,lineWidth,'500 34px system-ui','#f2e8d5');

  // Linked rows disclose both the name and the actual destination before a visitor opens it.
  const rows = [];
  const start = 290, gap = 14, height = 130;
  for (const [index,link] of links.entries()) {
    const y = start + index * (height + gap);
    ctx.fillStyle = '#e0d0b6';
    ctx.fillRect(margin,y,lineWidth,height);
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(margin+2,y+2,lineWidth-4,height-4);
    const url = new URL(link.href);
    const host = url.host.replace(/^www\./,'');
    const label = link.label === 'Website' ? host : link.label;
    textLine(ctx,label,margin+26,y+55,lineWidth-125,'700 42px system-ui','#204537');
    textLine(ctx,host+url.pathname.replace(/\/$/,''),margin+26,y+100,lineWidth-125,'450 28px system-ui','#5b6b5c');

    const ax=pixels.width-margin-43,ay=y+height/2;
    ctx.beginPath();
    ctx.moveTo(ax-13,ay+13);
    ctx.lineTo(ax+12,ay-12);
    ctx.lineTo(ax-9,ay-12);
    ctx.moveTo(ax+12,ay-12);
    ctx.lineTo(ax+12,ay+9);
    ctx.lineWidth=4;
    ctx.strokeStyle='#77562e';
    ctx.stroke();
    rows.push({x:margin,y,width:lineWidth,height,link});
  }
  if (links.length < 3 && room.work) {
    const y = start + links.length * (height + gap) + 27;
    textLine(ctx,'Featured work',margin,y,lineWidth,'650 28px system-ui','#756044');
    ctx.font = '500 31px system-ui';
    const words = room.work.trim().split(/\s+/);
    const lines = [];
    let line = '';
    for (const word of words) {
      const next = line ? line+' '+word : word;
      if (line && ctx.measureText(next).width > lineWidth) { lines.push(line);line=word; }
      else line=next;
    }
    if (line) lines.push(line);
    const count=Math.max(1,Math.floor((pixels.height-y-16)/41));
    lines.slice(0,count).forEach((value,i)=>{
      const more=i===count-1 && lines.length>count;
      textLine(ctx,more?value+'…':value,margin,y+43+i*41,lineWidth,'500 31px system-ui','#294638');
    });
  }
  return rows;
}

export function createPortfolioWall(layer) {
  const group = new THREE.Group();
  group.name = 'Building portfolio';
  group.visible = false;
  const canvas = document.createElement('canvas');
  canvas.width = pixels.width;
  canvas.height = pixels.height;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(faceWidth,faceHeight),
    new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
  panel.position.set(0,faceY,faceZ);
  group.add(panel);

  const cube = new THREE.BoxGeometry(1,1,1);
  const bronze = new THREE.MeshStandardMaterial({color:'#b78f54',metalness:.65,roughness:.38});
  const stone = new THREE.MeshStandardMaterial({color:'#d9bea1',roughness:.86});
  const enamel = new THREE.MeshStandardMaterial({color:'#25493d',roughness:.55,metalness:.13});
  function block(material,x,y,z,w,h,d) {
    const mesh = new THREE.Mesh(cube,material);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    group.add(mesh);
  }
  block(stone,0,.12,0,faceWidth+1,.24,1.2);
  block(bronze,0,.25,0,faceWidth+.78,.055,1);
  block(stone,0,.53,-.02,faceWidth+.49,.52,.74);
  block(enamel,0,faceY,0,faceWidth+.18,faceHeight+.12,.46);
  for (const side of [-1,1]) {
    block(bronze,side*(faceWidth/2+.045),faceY,.17,.09,faceHeight+.16,.23);
    block(bronze,0,faceY+side*(faceHeight/2+.04),.17,faceWidth+.18,.08,.23);
  }
  group.traverse(object=>object.layers.set(layer));
  let activeRows = [];

  function show(room,target) {
    activeRows = paintPortfolio(ctx,room);
    texture.needsUpdate = true;
    group.position.set(target.x,0,target.z);
    group.rotation.y = target.angle;
    group.visible = true;
    group.updateWorldMatrix(true,true);
    const center = panel.getWorldPosition(new THREE.Vector3());
    return {x:center.x,y:faceY-.3,z:center.z,width:faceWidth+1,height:faceHeight+1,angle:target.angle};
  }

  function hit(raycaster) {
    if (!group.visible) return null;
    const intersection = raycaster.intersectObject(panel,false)[0];
    if (!intersection?.uv) return null;
    const x = intersection.uv.x * pixels.width;
    const y = (1-intersection.uv.y) * pixels.height;
    return activeRows.find(row=>x>=row.x && x<=row.x+row.width && y>=row.y && y<=row.y+row.height)?.link || null;
  }
  return {group,show,hit,hide(){group.visible=false;activeRows=[]}};
}
