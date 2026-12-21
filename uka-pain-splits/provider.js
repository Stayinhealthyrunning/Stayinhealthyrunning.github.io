// Fetch the six editions of the chosen distance. Searches and comparisons stay in this tab.
const base='https://uka-pain-resultat.nearpivot2.chatgpt.site/v1/';
export async function resultsFor(active,lists){
  const editions=lists.filter(m=>m.family===active.family);
  const responses=await Promise.all(editions.map(async m=>{
    const key=m.year+'-'+m.family;
    const response=await fetch(base+key+'.json',{mode:'cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(24000)});
    if(!response.ok||!response.headers.get('content-type')?.includes('application/json'))throw Error('Kunde inte hämta '+key);
    return [key,await response.json()];
  }));
  return Object.fromEntries(responses);
}
