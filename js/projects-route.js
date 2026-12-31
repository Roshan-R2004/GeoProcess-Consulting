/* ==========================================================================
   GeoProcess Consulting — Interactive Scroll-Scrubbed S-Curve Project Route
   Pure ES6 Vanilla JS + Dynamic SVG Path (Zero Frameworks)
   ========================================================================== */
(function () {
  'use strict';

  const section = document.getElementById('projects-route-section');
  const stage = document.getElementById('route-stage');
  const svg = document.getElementById('route-svg');
  const trackPath = document.getElementById('route-track-path');
  const progressPath = document.getElementById('route-progress-path');
  const traveler = document.getElementById('route-traveler');
  const minimap = document.getElementById('route-minimap');
  const minimapNodesWrap = document.getElementById('route-minimap-nodes');
  const minimapFill = document.getElementById('route-minimap-fill');
  const minimapTooltip = document.getElementById('route-minimap-tooltip');

  if (!section || !stage || !svg || !trackPath || !progressPath || !traveler) return;

  let pathLength = 0;
  let visibleRows = [];
  let rowMilestones = [];
  let rafPending = false;

  function getVisibleRows() {
    return Array.from(stage.querySelectorAll('.route-row:not(.is-hidden)'));
  }

  function buildMinimap() {
    if (!minimapNodesWrap) return;
    minimapNodesWrap.innerHTML = '';
    visibleRows.forEach((row, idx) => {
      const code = row.dataset.code || ('P' + (idx + 1));
      const title = row.dataset.title || code;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'minimap-node';
      btn.dataset.index = String(idx);
      btn.dataset.code = code;
      btn.title = code + ' — ' + title;
      btn.textContent = code;
      btn.addEventListener('click', () => {
        const y = row.getBoundingClientRect().top + window.scrollY - 120;
        window.scrollTo({ top: y, behavior: 'smooth' });
      });
      minimapNodesWrap.appendChild(btn);
    });
  }

  function buildPath() {
    visibleRows = getVisibleRows();
    const stageRect = stage.getBoundingClientRect();
    const w = Math.max(stage.clientWidth, 300);
    const h = Math.max(stage.scrollHeight, 400);

    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('width', String(w));
    svg.setAttribute('height', String(h));

    if (!visibleRows.length) {
      trackPath.setAttribute('d', '');
      progressPath.setAttribute('d', '');
      traveler.style.opacity = '0';
      if (minimap) minimap.classList.remove('visible');
      return;
    }

    // Re-assign alternating sides cleanly among currently visible rows
    visibleRows.forEach((row, idx) => {
      row.classList.toggle('side-right-rail', idx % 2 === 1);
      row.classList.toggle('side-left-rail', idx % 2 === 0);
    });

    // Measure exact waypoint centers relative to stage
    const pts = visibleRows.map((row) => {
      const dot = row.querySelector('.route-node-dot');
      const r = dot.getBoundingClientRect();
      return {
        row,
        dot,
        x: r.left - stageRect.left + r.width / 2,
        y: r.top - stageRect.top + r.height / 2
      };
    });

    // Construct smooth continuous S-curve vertical + cubic Bezier route
    const startY = Math.max(0, pts[0].y - 90);
    let d = `M ${pts[0].x.toFixed(1)} ${startY.toFixed(1)} L ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;

    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dy = b.y - a.y;
      if (Math.abs(a.x - b.x) < 4) {
        d += ` L ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      } else {
        const c1y = a.y + dy * 0.48;
        const c2y = b.y - dy * 0.48;
        d += ` C ${a.x.toFixed(1)} ${c1y.toFixed(1)}, ${b.x.toFixed(1)} ${c2y.toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      }
    }

    const last = pts[pts.length - 1];
    const endY = Math.min(h, last.y + 90);
    d += ` L ${last.x.toFixed(1)} ${endY.toFixed(1)}`;

    trackPath.setAttribute('d', d);
    progressPath.setAttribute('d', d);

    pathLength = progressPath.getTotalLength();
    progressPath.style.strokeDasharray = `${pathLength}`;

    // Map each row's waypoint Y to approximate path length fraction
    rowMilestones = pts.map((p) => {
      // Binary-ish sample along path to match p.y closely
      let bestLen = 0;
      let bestDist = Infinity;
      const steps = 160;
      for (let s = 0; s <= steps; s++) {
        const l = (s / steps) * pathLength;
        const pt = progressPath.getPointAtLength(l);
        const dist = Math.hypot(pt.x - p.x, pt.y - p.y);
        if (dist < bestDist) {
          bestDist = dist;
          bestLen = l;
        }
      }
      return { row: p.row, dot: p.dot, y: p.y, len: bestLen };
    });

    buildMinimap();
    updateOnScroll();
  }

  function updateOnScroll() {
    rafPending = false;
    if (!visibleRows.length || pathLength <= 0) return;

    const stageRect = stage.getBoundingClientRect();
    const anchorY = window.innerHeight * 0.46;
    const localScrollY = anchorY - stageRect.top;

    // Show/hide sticky bottom minimap only while scrolling through the projects route
    if (minimap) {
      const inView = stageRect.top < window.innerHeight * 0.65 && stageRect.bottom > window.innerHeight * 0.25;
      minimap.classList.toggle('visible', inView);
    }

    // Find exact path length corresponding to current localScrollY by searching monotonic Y along SVG path
    let targetLen = 0;
    const firstY = rowMilestones[0] ? Math.max(0, rowMilestones[0].y - 90) : 0;
    const lastY = rowMilestones[rowMilestones.length - 1] ? rowMilestones[rowMilestones.length - 1].y + 90 : stage.scrollHeight;

    if (localScrollY <= firstY) {
      targetLen = 0;
    } else if (localScrollY >= lastY) {
      targetLen = pathLength;
    } else {
      // Binary search since path Y increases monotonically from top to bottom
      let lo = 0;
      let hi = pathLength;
      for (let iter = 0; iter < 18; iter++) {
        const mid = (lo + hi) * 0.5;
        const pt = progressPath.getPointAtLength(mid);
        if (pt.y < localScrollY) lo = mid;
        else hi = mid;
      }
      targetLen = (lo + hi) * 0.5;
    }

    progressPath.style.strokeDashoffset = String(Math.max(0, pathLength - targetLen));

    // Move glowing traveler node to exact tip of drawn path
    const tip = progressPath.getPointAtLength(targetLen);
    traveler.style.opacity = '1';
    traveler.style.transform = `translate(${tip.x.toFixed(1)}px, ${tip.y.toFixed(1)}px) translate(-50%, -50%)`;

    // Activate passed milestones & track active index
    let activeIdx = 0;
    rowMilestones.forEach((m, idx) => {
      const passed = targetLen >= m.len - 18;
      m.row.classList.toggle('is-reached', passed);
      if (passed) activeIdx = idx;
    });

    // Sync sticky bottom minimap
    if (minimapNodesWrap) {
      const buttons = Array.from(minimapNodesWrap.querySelectorAll('.minimap-node'));
      buttons.forEach((btn, idx) => {
        btn.classList.toggle('passed', idx <= activeIdx);
        btn.classList.toggle('active', idx === activeIdx);
      });
      const pct = buttons.length > 1 ? (activeIdx / (buttons.length - 1)) * 100 : 100;
      if (minimapFill) minimapFill.style.width = pct.toFixed(1) + '%';
      if (minimapTooltip && buttons[activeIdx]) {
        const activeBtn = buttons[activeIdx];
        const barRect = minimapNodesWrap.getBoundingClientRect();
        const btnRect = activeBtn.getBoundingClientRect();
        const leftPx = btnRect.left - barRect.left + btnRect.width / 2;
        minimapTooltip.textContent = activeBtn.dataset.code || '';
        minimapTooltip.style.left = leftPx.toFixed(1) + 'px';
        minimapTooltip.style.opacity = '1';
      }
    }
  }

  function scheduleScroll() {
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(updateOnScroll);
    }
  }

  // Wire category filter pills specifically for the route rows
  const filterPills = section.querySelectorAll('.route-filter-pill');
  filterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      filterPills.forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      const filter = pill.dataset.routeFilter || 'all';
      stage.querySelectorAll('.route-row').forEach((row) => {
        const cats = (row.dataset.category || '').toLowerCase();
        const match = filter === 'all' || cats.includes(filter);
        row.classList.toggle('is-hidden', !match);
      });
      requestAnimationFrame(buildPath);
    });
  });

  window.addEventListener('scroll', scheduleScroll, { passive: true });
  window.addEventListener('resize', () => requestAnimationFrame(buildPath));
  window.addEventListener('load', buildPath);
  document.addEventListener('DOMContentLoaded', () => {
    buildPath();
    setTimeout(buildPath, 250);
  });
})();
