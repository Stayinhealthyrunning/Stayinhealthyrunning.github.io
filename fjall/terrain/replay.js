// Distance along the supplied GPX segments, in metres. Gaps have no length.
function metres(a, b) {
  const rad = Math.PI / 180;
  const h = Math.sin((b[1] - a[1]) * rad / 2) ** 2
    + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin((b[0] - a[0]) * rad / 2) ** 2;
  return 12742017.6 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function indexRoute(segments) {
  const edges = [];
  let length = 0;
  for (const points of segments) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const distance = metres(a, b);
      if (!distance) continue;
      length += distance;
      edges.push({a, b, distance, end: length});
    }
  }
  function position(m) {
    if (!edges.length) return null;
    const target = Math.max(0, Math.min(length, m));
    let left = 0, right = edges.length - 1;
    while (left < right) {
      const middle = (left + right) >>> 1;
      if (edges[middle].end < target) left = middle + 1;
      else right = middle;
    }
    const {a, b, distance, end} = edges[left];
    const f = 1 - (end - target) / distance;
    return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])];
  }
  return {length, position};
}

export function setupReplay({button, slider, label, marker, onPosition}) {
  const km = new Intl.NumberFormat('sv-SE', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  let route, project, frame, previous, distance = 0;
  function paint() {
    if (!route?.length || !project) return;
    const point = route.position(distance);
    const [x, y] = project(point);
    onPosition?.(point, distance);
    marker.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)';
    marker.hidden = false;
    slider.value = distance;
    label.textContent = km.format(distance / 1000) + ' / ' + km.format(route.length / 1000) + ' km';
    slider.setAttribute('aria-valuetext', label.textContent);
  }
  function pause() {
    cancelAnimationFrame(frame);
    previous = frame = undefined;
    button.textContent = 'Spela bana';
  }
  function tick(now) {
    if (previous !== undefined) distance = Math.min(route.length, distance + route.length * (now - previous) / 60000);
    previous = now;
    paint();
    if (distance >= route.length) pause();
    else frame = requestAnimationFrame(tick);
  }
  button.onclick = () => {
    if (frame !== undefined) return pause();
    if (distance >= route.length) distance = 0;
    button.textContent = 'Pausa';
    frame = requestAnimationFrame(tick);
  };
  slider.oninput = () => { pause(); distance = Number(slider.value); paint(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  return {
    select(segments) {
      pause();
      route = indexRoute(segments);
      project = undefined;
      distance = 0;
      slider.max = route.length;
      slider.value = 0;
      button.disabled = slider.disabled = !route.length;
      marker.hidden = true;
      label.textContent = '';
    },
    setProjection(fn) { project = fn; paint(); }
  };
}
