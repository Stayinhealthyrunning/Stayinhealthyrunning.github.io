import {clock} from './duel-times.js';
export function personalView(cards){
  const root=document.querySelector('.raceViewport');
  if(!root)return;
  const make=(tag,cls,label)=>{
    const el=document.createElement(tag);el.className=cls;
    if(label)el.textContent=label;
    return el;
  };
  const host=make('div','soloReplay'),box=make('aside','soloInsights');
  box.setAttribute('aria-label','Personliga insikter');
  root.before(host);host.append(root,box);
  const top=make('div','soloTop'),toggle=make('button','soloToggle','Personliga insikter');
  const list=make('div','soloList');list.id='soloList';
  toggle.setAttribute('aria-controls',list.id);
  top.append(toggle);box.append(top,list);
  const setOpen=open=>{
    host.classList.toggle('folded',!open);
    toggle.setAttribute('aria-expanded',String(open));list.hidden=!open;
  };
  setOpen(!matchMedia('(max-height: 480px)').matches);
  toggle.onclick=()=>setOpen(list.hidden);
  if(!cards.length){
    list.append(make('p','soloEmpty','Det behövs fler registrerade mellantider för att jämföra delsträckorna.'));
    return;
  }
  const select=make('select','soloSelect');
  select.setAttribute('aria-label','Välj personlig insikt');
  const buttons=cards.map(({type,title,label,detail,time},i)=>{
    select.add(new Option(title,String(i)));
    const b=make('button','soloCard');
    b.dataset.kind=type;
    const head=make('span','soloTitle',title);
    const where=make('strong','soloWhere',label);
    const value=make('span','soloValue',detail);
    const jump=make('span','soloJump','↗ '+clock(time));
    b.append(head,where,value,jump);
    b.setAttribute('aria-label',title+'. '+label+'. '+detail+'. Hoppa till '+clock(time));
    b.onclick=()=>{
      choose(i);
      const slider=document.getElementById('time');
      slider.value=String(time);slider.oninput();
      root.scrollIntoView({block:'nearest'});
    };
    list.append(b);return b;
  });
  top.append(select);
  function choose(i){
    select.selectedIndex=i;
    buttons.forEach((b,j)=>b.classList.toggle('chosen',i===j));
  }
  select.onchange=()=>choose(select.selectedIndex);
  choose(0);
  let current=-1;
  return elapsed=>{
    const i=cards.findIndex(c=>elapsed>c.start&&elapsed<=c.end);
    if(i===current)return;
    current=i;
    buttons.forEach((b,j)=>b.classList.toggle('here',j===i));
    if(i>=0&&document.activeElement!==select&&!box.contains(document.activeElement))choose(i);
  };
}
