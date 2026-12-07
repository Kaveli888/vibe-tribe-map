import * as T from '/three/three.module.js';
import {resident} from './assets/residents.js';

export function avatar(scene){
  const root=new T.Group();scene.add(root);
  let current,appearance='',lastTime=0,travel=0;
  function apply(style){
    const key=[style.skin,style.jacket,style.gear,style.hairStyle,style.outfit].join('/');
    if(key===appearance)return;
    const next=resident(0,style);next.root.scale.setScalar(1.46);
    if(current){root.remove(current.root);current.dispose()}
    root.add(next.root);current=next;appearance=key;
  }
  apply({skin:'#c6845a',jacket:'#e9755b',gear:'headphones',hairStyle:'short',outfit:'jacket'});
  return {root,apply,dispose(){current?.dispose();scene.remove(root)},animate(time,moving,flying,distance){
    if(moving&&!flying)travel+=distance??Math.min(.08,Math.max(0,time-lastTime))*1.5;
    lastTime=time;current.pose(travel,moving,flying);
  }};
}
