// Tribe Center occupies a 2 × 2 plaza. All other rooms occupy one square.
export function createRoomTiles(db) {
  db.exec('CREATE TABLE IF NOT EXISTS room_tiles(room TEXT PRIMARY KEY, x INTEGER NOT NULL, y INTEGER NOT NULL, UNIQUE(x,y))');
  const list=db.prepare('SELECT room,x,y FROM room_tiles ORDER BY rowid');
  const existing=db.prepare('SELECT x,y FROM room_tiles WHERE room=?');
  const insert=db.prepare('INSERT INTO room_tiles VALUES(?,?,?)');
  function attach(room) {
    if(room==='tribe-center'||existing.get(room))return;
    const occupied=[{x:0,y:0},{x:1,y:0},{x:0,y:1},{x:1,y:1},...list.all()];
    const used=new Set(occupied.map(p=>p.x+','+p.y));
    let best, distance=Infinity;
    for(const tile of occupied){
      for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){
        const x=tile.x+dx,y=tile.y+dy;
        const score=(x-.5)**2+(y-.5)**2;
        if(score<distance&&!used.has(x+','+y)){best={x,y};distance=score}
      }
    }
    insert.run(room,best.x,best.y);
  }
  return {attach,list:()=>[{room:'tribe-center',x:0,y:0},...list.all()]};
}
