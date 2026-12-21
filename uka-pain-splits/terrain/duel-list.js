import {parseTimeRow,clock,simulate} from './duel-times.js';
export function readList(text,track,length){
  const [header,...lines]=text.trim().split(/\r?\n/);
  if(header!==[track.id,track.year,track.sha256].join(';'))throw Error('Fel bana, år eller GPX-version.');
  if(lines.length<2||lines.length>20000)throw Error('Ange 2–20 000 rader.');
  return lines.map((line,i)=>{
    try{return parseTimeRow(line,length)}
    catch{throw Error('Fel på rad '+(i+2)+'. Kontrollera tider och avstånd.')}
  });
}
export function attachList(track,length,colors,apply,recordedRows=null){
  const el=id=>document.getElementById(id);
  el('signature').textContent=[track.id,track.year,track.sha256].join(';');
  let rows=[],chosen=[],source='demo',revision=0;
  const list=el('choices'),button=el('raceList');
  function paint(){
    const filter=el('filter').value.trim();
    list.replaceChildren();
    const matches=rows.map((row,i)=>[i,clock(row.at(-1)[1]),row.length-2])
      .filter(([i,time])=>!filter||time.includes(filter)||String(i+1)===filter);
    el('total').textContent=(source==='chips'?'Registrerade tider':source==='demo'?'Simulerade tider':'Inläst lista')+' · '+matches.length+' träffar'+(matches.length>100?' · visar 100':'');
    for(const [i,time,count] of matches.slice(0,100)){
      const item=document.createElement('button'),index=chosen.indexOf(i);
      item.textContent='#'+(i+1)+' · '+time+' · '+count+' kontroller'+(rows[i].figure==='woman'?' · K':rows[i].figure==='man'?' · M':'');
      item.disabled=index<0&&chosen.length===4;
      item.setAttribute('aria-pressed',String(index>=0));
      if(index>=0)item.style.cssText='color:#10231f;background:'+colors[index];
      item.onclick=()=>{if(index<0)chosen.push(i);else chosen.splice(index,1);paint()};
      list.append(item);
    }
    const selected=el('selected');selected.replaceChildren();
    chosen.forEach((i,j)=>{
      const b=document.createElement('button');
      b.textContent='#'+(i+1)+' ×';b.style.cssText='color:#10231f;background:'+colors[j];
      b.onclick=()=>{chosen.splice(j,1);paint()};selected.append(b);
    });
    button.disabled=chosen.length<2;
    button.textContent='Använd valda ('+chosen.length+'/4)';
  }
  el('filter').oninput=paint;
  function useChips(){
    revision++;
    rows=recordedRows;source='chips';chosen=[];
    el('filter').value='';el('listError').textContent='';paint();
  }
  if(recordedRows){
    el('chipList').hidden=false;
    el('chipList').onclick=useChips;
    useChips();
  }
  el('example').onclick=()=>{
    revision++;
    rows=simulate(8,length).map(row=>{
      const sample=row.filter((_,i)=>i===0||i===row.length-1||i%40===0);
      sample.figure=row.figure;
      return sample;
    });
    source='demo';chosen=[];el('filter').value='';el('listError').textContent='';paint();
  };
  el('file').onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    const ticket=++revision;source='file';
    e.target.value='';rows=[];chosen=[];el('filter').value='';paint();
    try{
      if(f.size>4000000)throw Error('Filen är större än 4 MB.');
      const text=await f.text();
      if(ticket!==revision)return;
      rows=readList(text,track,length);el('listError').textContent='';paint();
    }catch(err){if(ticket===revision)el('listError').textContent=err.message}
  };
  button.onclick=()=>{
    if(chosen.length<2||chosen.length>4)return;
    apply(chosen.map(i=>rows[i]),chosen.map(i=>'#'+(i+1)),source==='demo',source==='chips');
    el('picker').open=false;el('play').scrollIntoView({block:'end'});
  };
}
