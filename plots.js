import {plotCount,plotTile} from './assets/plot-grid.js';

export function createPlots(db,tiles) {
  db.exec('CREATE TABLE IF NOT EXISTS plot_claims(slot INTEGER PRIMARY KEY CHECK(slot >= 1), room TEXT NOT NULL UNIQUE)');
  const claimed = db.prepare('SELECT slot FROM plot_claims WHERE room=?');
  const occupied = db.prepare('SELECT slot FROM plot_claims UNION SELECT slot FROM drafts WHERE slot>=1');
  const reserve = db.prepare('INSERT INTO plot_claims(slot,room) VALUES(?,?)');

  function state() {
    const slots = new Set([...occupied.all().map(row=>row.slot),...tiles.standing()]);
    return {slots,count:plotCount};
  }
  function nextSlot(slots, start) {
    while(slots.has(start))start++;
    return start;
  }
  // Every free address can be claimed. Without a request, the one nearest the plaza is used.
  const distance=slot=>{const {x,y}=plotTile(slot);return (x-.5)**2+(y-.5)**2};
  function freeSlots(slots) {
    return Array.from({length:plotCount},(_,i)=>i+1).filter(slot=>!slots.has(slot)).sort((a,b)=>distance(a)-distance(b)||a-b);
  }
  return {
    list() {
      const {slots,count}=state();
      return Array.from({length:count},(_,i)=>({slot:i+1,available:!slots.has(i+1)}));
    },
    claimFor(room) {return claimed.get(room)?.slot ?? null},
    reserve(room, requested) {
      const {slots,count}=state();
      const slot=requested ?? nextSlot(slots,1);
      if(slot>count || slots.has(slot))return null;
      reserve.run(slot,room);
      return slot;
    },
    // A member claims any free address: the one requested, or the one nearest the plaza.
    claim(room, requested) {
      const free=freeSlots(state().slots);
      const slot=requested===undefined?free[0]:free.find(candidate=>candidate===requested);
      if(slot===undefined)return null;
      reserve.run(slot,room);
      return slot;
    },
    // Rooms approved without an address take the free one nearest the plaza, or a lot beyond the rings.
    approvalSlot(room) {
      const held=claimed.get(room)?.slot;
      if(held!==undefined)return held;
      const slots=state().slots;
      return freeSlots(slots)[0] ?? nextSlot(slots,plotCount+1);
    }
  };
}
