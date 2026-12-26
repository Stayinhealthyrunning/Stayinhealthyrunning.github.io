// One speculative window. Never replace the visible window on speculative completion.
export function nextCell(cell,d){
  const here=cell(d).join();
  for(let i=10;i<=180;i+=10){
    const next=cell(d+i);
    if(next.join()!==here){
      // A few metres in a corner can alternate the speculative target
      // every frame. Prefer the exit cell if the next step stays away.
      const exit=cell(d+i+10);
      return exit.join()===here?next:exit;
    }
  }
  return cell(d);
}
export function ahead(load){
  let candidate;
  function request(x,y){
    const item={key:x+','+y};
    item.promise=load(x,y).then(value=>item.value=value).catch(error=>{
      if(candidate===item)candidate=null;
      throw error;
    });
    return item;
  }
  return {
    prepare(x,y){
      if(candidate?.key===x+','+y)return candidate.value;
      candidate=request(x,y);
      candidate.promise.catch(()=>{}); // foreground demand retries after a failed preload
    },
    take(x,y){
      // A short intermediate crossing must not evict the exit window.
      if(candidate?.key!==x+','+y)return request(x,y);
      const item=candidate;
      candidate=null;
      return item;
    }
  };
}
