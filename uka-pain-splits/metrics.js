export function seconds(value){
  let s=String(value??'').trim();
  if(/^\d{3,4}$/.test(s)) s=s.slice(0,-2)+':'+s.slice(-2);
  if(/^\d{5,6}$/.test(s)) s=s.slice(0,-4)+':'+s.slice(-4,-2)+':'+s.slice(-2);
  const a=s.match(/^(\d{1,2}):([0-5]\d)(?::([0-5]\d))?$/);
  if(!a)return null;
  const n=3600*Number(a[1])+60*Number(a[2])+Number(a[3]||0);
  return n>0&&n<360000?n:null;
}
export function time(t,brief=false){
  if(t==null||!Number.isInteger(t)||t<0)return '–';
  const pad=x=>String(x).padStart(2,'0');
  return Math.floor(t/3600)+':'+pad(Math.floor(t/60)%60)+(brief?'':':'+pad(t%60));
}
export function compare(a,b){
  if(!a||!b)return null;
  return {gap:Math.abs(b-a),leader:a<b?'A':a>b?'B':null};
}
export function plan(target,pause){
  if(!target||!Number.isInteger(pause)||pause<0||pause*60>=target)return null;
  return {total:target,run:target-pause*60,stop:pause*60};
}
export function fieldText(t,f){
  if(!f||!t)return '';
  const idx=f.q.findIndex(x=>t<=x*60), thresholds=[10,25,50,75,90];
  const text=idx<0?'långsammare än P90':idx===0?'vid eller före P10':'mellan P'+thresholds[idx-1]+' och P'+thresholds[idx];
  return 'Tiden ligger '+text+' i det valda fältet. Gränserna är avrundade till minuter.';
}
