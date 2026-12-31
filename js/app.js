/* ==========================================================================
   GeoProcess Consulting — 50/50 Hybrid Vanilla JS Engine
   Pure ES6 Vanilla JS — Zero Frameworks, Zero 404s, All P0/P1 Bugs Fixed
   ========================================================================== */
(function () {
  'use strict';

  /* 1. Preloader is handled by verbatim ./js/preloader.js */

  /* 2. Sticky Header & Auto-Closing Services Dropdown (Fixes P1 dropdown bug) */
  const header = document.querySelector('.site-header');
  const dropdownItems = document.querySelectorAll('.nav-item.has-dropdown');

  function closeAllDropdowns() {
    dropdownItems.forEach((item) => item.classList.remove('open'));
  }

  dropdownItems.forEach((item) => {
    const trigger = item.querySelector('.nav-link');
    item.addEventListener('mouseenter', () => item.classList.add('open'));
    item.addEventListener('mouseleave', () => item.classList.remove('open'));
    if (trigger) {
      trigger.addEventListener('click', (e) => {
        if (!item.classList.contains('open')) {
          e.preventDefault();
          closeAllDropdowns();
          item.classList.add('open');
        }
      });
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav-item.has-dropdown')) closeAllDropdowns();
  });

  if (header) {
    const onScroll = () => {
      header.classList.toggle('scrolled', window.scrollY > 28);
      if (window.scrollY > 40) closeAllDropdowns();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* 3. Mobile Navigation Drawer */
  const menuToggle = document.getElementById('mobile-menu-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const mobileClose = document.getElementById('mobile-drawer-close');

  function setDrawer(open) {
    if (!mobileDrawer) return;
    mobileDrawer.classList.toggle('open', open);
    mobileDrawer.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => setDrawer(true));
    if (mobileClose) mobileClose.addEventListener('click', () => setDrawer(false));
    mobileDrawer.addEventListener('click', (e) => {
      if (e.target === mobileDrawer) setDrawer(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileDrawer.classList.contains('open')) setDrawer(false);
    });
  }

  /* 4. Interactive 3D-Style Wireframe Globe (Emerald + Cyan Nodes, Zero External Libs) */
  const globeCanvas = document.getElementById('globe-canvas');
  if (globeCanvas && globeCanvas.getContext) {
    const ctx = globeCanvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 210;
    globeCanvas.width = size * dpr;
    globeCanvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const R = 78;
    let rotY = 0.6;
    const rotX = 0.28;
    let isDragging = false;
    let lastX = 0;
    let pulse = 0;

    const hubs = [
      [20.3, 85.8],
      [25.2, 55.3],
      [51.5, -0.1],
      [-33.8, 151.2],
      [39.8, -98.5]
    ];

    function project(latDeg, lonDeg) {
      const lat = (latDeg * Math.PI) / 180;
      const lon = (lonDeg * Math.PI) / 180 + rotY;
      const x = Math.cos(lat) * Math.sin(lon);
      const y = Math.sin(lat);
      const z = Math.cos(lat) * Math.cos(lon);
      const y2 = y * Math.cos(rotX) - z * Math.sin(rotX);
      const z2 = y * Math.sin(rotX) + z * Math.cos(rotX);
      return { x: cx + x * R, y: cy - y2 * R, z: z2 };
    }

    function drawGlobe() {
      ctx.clearRect(0, 0, size, size);
      const grad = ctx.createRadialGradient(cx - 18, cy - 18, 12, cx, cy, R + 16);
      grad.addColorStop(0, 'rgba(67, 228, 154, 0.22)');
      grad.addColorStop(0.6, 'rgba(76, 243, 255, 0.14)');
      grad.addColorStop(1, 'rgba(4, 16, 24, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, R + 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(76, 243, 255, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 0.8;
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        let started = false;
        for (let lon = 0; lon <= 360; lon += 10) {
          const p = project(lat, lon);
          if (p.z > -0.15) {
            if (!started) { ctx.moveTo(p.x, p.y); started = true; }
            else ctx.lineTo(p.x, p.y);
          } else started = false;
        }
        ctx.strokeStyle = 'rgba(129, 210, 190, 0.22)';
        ctx.stroke();
      }

      for (let lon = 0; lon < 360; lon += 30) {
        ctx.beginPath();
        let started = false;
        for (let lat = -90; lat <= 90; lat += 8) {
          const p = project(lat, lon);
          if (p.z > -0.15) {
            if (!started) { ctx.moveTo(p.x, p.y); started = true; }
            else ctx.lineTo(p.x, p.y);
          } else started = false;
        }
        ctx.strokeStyle = 'rgba(76, 243, 255, 0.2)';
        ctx.stroke();
      }

      const pRing = 3.5 + Math.sin(pulse) * 2.2;
      hubs.forEach(([lat, lon], idx) => {
        const p = project(lat, lon);
        if (p.z > 0) {
          const color = idx % 2 === 0 ? '#43e49a' : '#4CF3FF';
          ctx.beginPath();
          ctx.arc(p.x, p.y, pRing + 2.5, 0, Math.PI * 2);
          ctx.strokeStyle = idx % 2 === 0 ? 'rgba(67,228,154,0.45)' : 'rgba(76,243,255,0.45)';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
        }
      });

      if (!isDragging) rotY += 0.0055;
      pulse += 0.05;
      requestAnimationFrame(drawGlobe);
    }

    globeCanvas.addEventListener('pointerdown', (e) => {
      isDragging = true;
      lastX = e.clientX;
      globeCanvas.setPointerCapture(e.pointerId);
    });
    globeCanvas.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      rotY += (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
    });
    globeCanvas.addEventListener('pointerup', () => { isDragging = false; });
    globeCanvas.addEventListener('pointercancel', () => { isDragging = false; });
    drawGlobe();
  }

  /* 5. Animated Stat Counters */
  const counters = document.querySelectorAll('[data-count]');
  if (counters.length) {
    const animateCounter = (el) => {
      if (el.dataset.counted) return;
      el.dataset.counted = 'true';
      const target = parseInt(el.dataset.count, 10);
      const suffix = el.dataset.suffix || '';
      const barId = el.dataset.barTarget;
      const barEl = barId ? document.getElementById(barId) : null;
      const barReadout = barId ? document.querySelector('[data-bar-readout="' + barId + '"]') : null;
      const chartId = el.dataset.chartTarget;
      if (chartId) {
        const cols = document.querySelectorAll('#' + chartId + ' .years-bar-col');
        cols.forEach((col, i) => {
          setTimeout(() => {
            col.style.height = (col.dataset.height || '100') + '%';
          }, i * 95);
        });
      }
      const duration = 1250;
      const start = performance.now();
      const step = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        const current = Math.round(target * eased);
        el.textContent = current.toLocaleString() + suffix;
        if (barEl) barEl.style.width = (eased * 100).toFixed(1) + '%';
        if (barReadout) barReadout.textContent = current + ' / ' + target;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.25 });
    counters.forEach((c) => obs.observe(c));
  }

  /* 6. Interactive 4-Stage Video Workflow Switcher (Explicitly Scoped — P0 Bug Fixed!) */
  const wfButtons = document.querySelectorAll('.wf-stage-btn[data-wf-stage]');
  const wfPreview = document.querySelector('[data-workflow-preview]');
  if (wfButtons.length && wfPreview) {
    const wfBadge = wfPreview.querySelector('[data-wf-badge]');
    const wfTitle = wfPreview.querySelector('[data-wf-title]');
    const wfDesc = wfPreview.querySelector('[data-wf-desc]');
    const wfChips = wfPreview.querySelector('[data-wf-chips]');
    const wfVideo = wfPreview.querySelector('video');
    const wfSource = wfVideo ? wfVideo.querySelector('source') : null;

    const stages = {
      '1': {
        badge: 'STAGE 01 // INGESTION & AUDIT',
        title: 'Data Intake, CRS Verification & 1 sq.km Tiling',
        desc: 'Audit raw LAS/LAZ/E57 point clouds, UAV imagery, coordinate reference systems, vertical datums, and point density before production starts.',
        chips: ['LAS / LAZ / E57 / TIFF', 'CRS & Geoid Check', 'Strip Alignment'],
        video: './assets/videos/geoprocess-site-background.mp4',
        poster: './assets/images/lidar-oblique.jpg'
      },
      '2': {
        badge: 'STAGE 02 // AI + EXPERT CLASSIFICATION',
        title: 'Automated Macros + LiDAR classification Manual Refinement',
        desc: 'Combine AI-assisted segmentation with senior LiDAR classification review to separate bare earth, vegetation tiers, buildings, towers, and conductors.',
        chips: ['LiDAR classification & PDAL', 'ASPRS Classes', 'Human-in-the-Loop'],
        video: './assets/videos/advanced-classification.mp4',
        poster: './assets/images/advanced-classification.jpg'
      },
      '3': {
        badge: 'STAGE 03 // EXTRACTION & 3D MODELING',
        title: 'CAD Vectorization, DTM/DSM & LOD 400/500 BIM',
        desc: 'Transform classified point clouds into hydro-flattened DTMs, 3D breaklines, 3D civil CAD drawings, clash-free BIM models, and Enterprise GIS layers.',
        chips: ['3D CAD / CAD', 'BIM LOD 400-500', 'enterprise GIS / open-source GIS'],
        video: './assets/videos/feature-extraction.mp4',
        poster: './assets/images/3d-cad-bim-modeling.jpg'
      },
      '4': {
        badge: 'STAGE 04 // QA/QC & GLOBAL DELIVERY',
        title: 'Python Topology Validation & Zero-Rework Handoff',
        desc: 'Every deliverable passes automated Python topology checks, vertical RMSE validation, and senior engineer inspection prior to native format delivery.',
        chips: ['Python QA Scripts', 'RMSE Verification', '4-Hr Response SLA'],
        video: './assets/videos/lidar-powerline-vegetation-risk.mp4',
        poster: './assets/images/powerline-new.png'
      }
    };

    wfButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = stages[btn.dataset.wfStage];
        if (!s) return;
        wfButtons.forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');

        if (wfBadge) wfBadge.textContent = s.badge;
        if (wfTitle) wfTitle.textContent = s.title;
        if (wfDesc) wfDesc.textContent = s.desc;
        if (wfChips) wfChips.innerHTML = s.chips.map((c) => `<span class="wf-chip">${c}</span>`).join('');
        if (wfVideo && wfSource) {
          wfVideo.setAttribute('poster', s.poster);
          if (wfSource.getAttribute('src') !== s.video) {
            wfSource.setAttribute('src', s.video);
            wfVideo.load();
            wfVideo.play().catch(() => {});
          }
        }
      });
    });
  }

  /* 7. Deliverables Carousel & Filterable Projects (P0 Carousel Bug Fixed!) */
  const carouselViewport = document.getElementById('deliverables-viewport');
  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');

  if (carouselViewport) {
    const scrollByCard = (dir) => {
      const card = carouselViewport.querySelector('.project-card:not(.hidden)');
      const step = card ? card.offsetWidth + 24 : 420;
      carouselViewport.scrollBy({ left: dir * step, behavior: 'smooth' });
    };
    if (prevBtn) prevBtn.addEventListener('click', () => scrollByCard(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => scrollByCard(1));
  }

  const filterBtns = document.querySelectorAll('.filter-pill[data-filter]');
  const projectCards = document.querySelectorAll('.project-card[data-category]');
  if (filterBtns.length && projectCards.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter;
        filterBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        projectCards.forEach((card) => {
          const cats = (card.dataset.category || '').split(' ');
          card.classList.toggle('hidden', filter !== 'all' && !cats.includes(filter));
        });
        if (carouselViewport) carouselViewport.scrollTo({ left: 0, behavior: 'smooth' });
      });
    });
  }

  /* 8. Modals (Quick Quote + Project Detail) */
  const projectModal = document.getElementById('project-modal');
  const quoteModal = document.getElementById('quote-modal');

  function openModal(modal) {
    if (!modal) return;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('.project-read-more[data-project-title]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!projectModal) return;
      const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val || ''; };
      set('pm-title', btn.dataset.projectTitle);
      set('pm-meta', btn.dataset.projectMeta);
      set('pm-desc', btn.dataset.projectDesc);
      set('pm-scope', btn.dataset.projectScope);
      const img = document.getElementById('pm-img');
      if (img && btn.dataset.projectImg) {
        img.src = btn.dataset.projectImg;
        img.alt = btn.dataset.projectTitle || 'Deliverable preview';
      }
      openModal(projectModal);
    });
  });

  document.querySelectorAll('[data-open-quote]').forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      openModal(quoteModal);
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach((modal) => {
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(modal); });
    const closeBtn = modal.querySelector('.modal-close');
    if (closeBtn) closeBtn.addEventListener('click', () => closeModal(modal));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') document.querySelectorAll('.modal-backdrop.open').forEach(closeModal);
  });

  /* 9. Live Google Apps Script Contact / RFQ Dispatch (Single-Send, Zero Duplicates) */
  document.querySelectorAll('form[data-live-enquiry]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (form.dataset.submitting === '1') return;
      form.dataset.submitting = '1';

      const status = form.querySelector('.form-status');
      const submitBtn = form.querySelector('button[type="submit"]');
      const origBtnHtml = submitBtn ? submitBtn.innerHTML : '';

      const reqId = 'GPC-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7).toUpperCase();
      const reqInput = form.querySelector('input[name="request_id"]');
      if (reqInput) reqInput.value = reqId;

      const fd = new FormData(form);
      const params = new URLSearchParams();
      fd.forEach((val, key) => params.append(key, String(val)));

      if (!params.get('action')) params.set('action', 'contact');
      if (!params.get('subject')) params.set('subject', 'New GeoProcess Consulting Project Enquiry');
      if (!params.get('from_name')) params.set('from_name', 'GeoProcess Consulting Website');
      params.set('request_id', reqId);

      const endpoint = form.getAttribute('action');
      if (!endpoint) {
        form.dataset.submitting = '0';
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }
      if (status) {
        status.textContent = 'Sending enquiry to our engineering desk...';
        status.classList.remove('error');
        status.classList.add('success');
      }

      // Single POST with mode: 'no-cors' so Apps Script receives e.parameter ONCE and never double-fires on 302 redirect
      fetch(endpoint, {
        method: 'POST',
        mode: 'no-cors',
        body: params
      })
        .then(() => {
          if (status) {
            status.textContent = 'Enquiry delivered (Ref: ' + reqId + '). Our engineering desk will respond within 4 business hours.';
            status.classList.remove('error');
            status.classList.add('success');
          }
          form.reset();
        })
        .catch(() => {
          if (status) {
            status.textContent = 'Could not reach the server. Please email contact@geoprocessconsulting.in directly or message us on WhatsApp.';
            status.classList.remove('success');
            status.classList.add('error');
          }
        })
        .finally(() => {
          form.dataset.submitting = '0';
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = origBtnHtml;
          }
        });
    });
  });

  const waBtn = document.getElementById('rfq-whatsapp-btn');
  const rfqForm = document.getElementById('rfq-form');
  if (waBtn && rfqForm) {
    waBtn.addEventListener('click', () => {
      const name = (rfqForm.querySelector('[name="name"]')?.value || '').trim();
      const email = (rfqForm.querySelector('[name="email"]')?.value || '').trim();
      const service = (rfqForm.querySelector('[name="service"]')?.value || 'Geospatial Processing').trim();
      const message = (rfqForm.querySelector('[name="message"]')?.value || '').trim();
      const text = [
        'Hello GeoProcess Consulting Engineering Desk,',
        name ? `Name / Org: ${name}` : '',
        email ? `Email: ${email}` : '',
        `Service: ${service}`,
        message ? `Parameters: ${message}` : 'I would like to discuss a geospatial project estimate.'
      ].filter(Boolean).join('\n');
      window.open(`https://wa.me/917205666324?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    });
  }

  

  /* 11. Scroll Reveal */
  const reveals = document.querySelectorAll('.reveal');
  if (reveals.length && 'IntersectionObserver' in window) {
    const revObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revObs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach((el) => revObs.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('visible'));
  }

  /* AI Scope Advisor Launcher Fallback (native [data-open-ai-scope] is bound by ai-assistant.js) */
  document.querySelectorAll('[data-open-ai]:not([data-open-ai-scope])').forEach((btn) => {
    btn.addEventListener('click', () => {
      const launcher = document.querySelector('.gp-ai-launcher');
      if (launcher) launcher.click();
    });
  });

})();
