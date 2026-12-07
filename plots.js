import {plotCount} from './assets/plot-grid.js';

export function createPlots(db) {
  db.exec('CREATE TABLE IF NOT EXISTS plot_claims(slot INTEGER PRIMARY KEY CHECK(slot >= 1), room TEXT NOT NULL UNIQUE)');
  const claimed = db.prepare('SELECT slot FROM plot_claims WHERE room=?');
  const occupied = db.prepare('SELECT slot FROM plot_claims UNION SELECT slot FROM drafts WHERE slot>=1');
  const reserve = db.prepare('INSERT INTO plot_claims(slot,room) VALUES(?,?)');

  function state() {
    const addresses = occupied.all().map(row=>row.slot);
    const slots = new Set(addresses);
    return {slots,count:plotCount};
  }
  function nextSlot(slots, start) {
    while(slots.has(start))start++;
    return start;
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
    approvalSlot(room,isSquare) {
      const held=claimed.get(room)?.slot;
      if(held!==undefined)return held;
      const slots=state().slots;
      if(db.prepare('SELECT 1 FROM drafts WHERE slot=0').get())slots.add(0);
      return nextSlot(slots,isSquare?1:0);
    }
  };
}
