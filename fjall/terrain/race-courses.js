export const events={"idre": {"name": "Idre Fj\u00e4llmaraton", "slug": "idre-fjallmaraton-splits", "first": "idre-2026-45"}, "salen": {"name": "Fj\u00e4llmaraton S\u00e4len", "slug": "fjallmaraton-salen-splits", "first": "salen-2026-race-day-42"}, "are": {"name": "Fj\u00e4llmaraton \u00c5refj\u00e4llen", "slug": "fjallmaraton-arefjallen-splits", "first": "fjallmaraton-arefjallen-45-2026"}};
export function courseURL(race,id,settings={}){return "/fjall/terrain/?"+new URLSearchParams({spar:id,...settings})}
export function selectCourse(race,tracks,params){return tracks.find(t=>t.id===params.get("spar")&&t.race===race)}
export function editionTitle(r){return r.name}
