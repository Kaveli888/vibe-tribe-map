import {destinations} from './plot-grid.js';

export async function applyCivicEdits(rooms){
  try{
    const response=await fetch('/api/civic');
    if(!response.ok)return;
    const edits=await response.json();
    for(const room of rooms){
      const edit=edits[room.id];
      if(edit)Object.assign(room,{name:edit.name,story:edit.description,url:edit.website,accent:edit.color??room.accent,civicColor:edit.color,edited:true});
    }
    for(const venue of destinations){
      const edit=edits[venue.id];
      if(edit)Object.assign(venue,{name:edit.name,description:edit.description,color:edit.color??venue.color,website:edit.website});
    }
  }catch{/* Keep the built-in places when the server is unavailable. */}
}
