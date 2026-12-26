export async function resultsFor(active,lists){
 const area=document.body.dataset.area;
 return Object.fromEntries(await Promise.all(lists.filter(m=>m.family===active.family).map(async m=>{
 const key=m.year+'-'+m.family;
 const res=await fetch('https://fjallopp-resultat.nearpivot2.chatgpt.site/v1/'+area+'-'+key+'.json',{cache:'no-store',credentials:'omit'});
 if(!res.ok)throw Error('Kunde inte läsa resultat');
 return [key,await res.json()]})));
}