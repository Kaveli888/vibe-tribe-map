import {plotCount,plotTile} from './assets/plot-grid.js';

// Tribe Center occupies a 2 × 2 plaza. All other rooms occupy one square.
// A room with a city address sits on that address's square; others fill the
// nearest free square that no address owns.
const plaza=[{x:0,y:0},{x:1,y:0},{x:0,y:1},{x:1,y:1}];
const sides=[[0,-1],[1,0],[0,1],[-1,0]];
const key=({x,y})=>x+','+y;
const addressSquares=new Set(Array.from({length:plotCount},(_,i)=>key(plotTile(i+1))));

export function createRoomTiles(db) {
  db.exec('CREATE TABLE IF NOT EXISTS room_tiles(room TEXT PRIMARY KEY, x INTEGER NOT NULL, y INTEGER NOT NULL, UNIQUE(x,y))');
  const list=db.prepare('SELECT room,x,y FROM room_tiles ORDER BY rowid');
  const existing=db.prepare('SELECT x,y FROM room_tiles WHERE room=?');
  const holder=db.prepare('SELECT room FROM room_tiles WHERE x=? AND y=?');
  const insert=db.prepare('INSERT INTO room_tiles VALUES(?,?,?)');
  const remove=db.prepare('DELETE FROM room_tiles WHERE room=?');
  const occupied=()=>new Set([...plaza,...list.all()].map(key));
  function attach(room) {
    if(room==='tribe-center'||existing.get(room))return;
    const used=occupied();
    let best, distance=Infinity;
    for(const tile of [...plaza,...list.all()]){
      for(const [dx,dy] of sides){
        const x=tile.x+dx,y=tile.y+dy,cell=key({x,y});
        const score=(x-.5)**2+(y-.5)**2;
        if(score<distance&&!used.has(cell)&&!addressSquares.has(cell)){best={x,y};distance=score}
      }
    }
    insert.run(room,best.x,best.y);
  }
  // Put a room on its address's square. A square already held by another room stays
  // with it, and the room keeps or takes an unaddressed square instead.
  function place(room,slot) {
    if(room==='tribe-center')return;
    const cell=plotTile(slot),current=existing.get(room);
    if(!cell)return attach(room);
    if(current&&current.x===cell.x&&current.y===cell.y)return;
    if(holder.get(cell.x,cell.y))return attach(room);
    remove.run(room);
    insert.run(room,cell.x,cell.y);
  }
  // Addresses whose square a room already stands on. Claiming one would split the
  // owner's map square from their city plot, so these addresses stay unavailable.
  function standing() {
    const used=occupied(),held=new Set();
    for(let slot=1;slot<=plotCount;slot++)if(used.has(key(plotTile(slot))))held.add(slot);
    return held;
  }
  return {attach,place,standing,list:()=>[{room:'tribe-center',x:0,y:0},...list.all()]};
}
