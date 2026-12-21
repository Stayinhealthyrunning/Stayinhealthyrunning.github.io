// Slugs match config/events.json. Only explicitly registered GPX versions are selectable.
export const events = {
  "uka": {
    "name": "UKA PAIN",
    "slug": "uka-pain-splits/terrain",
    "first": "uka-pain-52-2025"
  }
};

export function courseURL(race, id, settings = {}) {
  const params = new URLSearchParams({spar:id, ...settings});
  return '/' + events[race].slug + '/?' + params;
}

export function selectCourse(race, tracks, params) {
  const courses = tracks.filter(t => t.race === race);
  const year = params.get('ar');
  const id = params.get('spar') ?? (year ? courses.find(t => t.year === year)?.id : events[race].first);
  const selected = courses.find(t => t.id === id && (year === null || t.year === year));
  if (!selected) throw Error('Banan finns inte för valt lopp och år. Välj en annan bana i banväljaren.');
  return selected;
}

export function editionTitle(route) {
  return route.name.replace(/ \d{4}$/, '');
}
