/* ==========================================================================
   GeoProcess Consulting — Interactive LiDAR Spatial Hotspot Inspector
   Pure ES6 Vanilla JS (Zero Frameworks, 60fps, Loaded Only on lidar.html)
   ========================================================================== */
(function () {
  'use strict';

  const HOTSPOT_DATA = {
    tower: {
      code: 'ASPRS CLASS 15 // TRANSMISSION STRUCTURE',
      title: 'Transmission Tower & Insulator Extraction',
      desc: 'Full 3D structural modeling of lattice towers, poles, cross-arms, and insulator attachment points extracted directly from high-density airborne and mobile LiDAR.',
      hRmse: '±1.5 cm',
      vRmse: '±2.0 cm',
      formats: 'DWG / DXF / IFC / LAS',
      qa: 'Automated + Senior Audit',
      link: './cad.html'
    },
    conductor: {
      code: 'ASPRS CLASS 14 // WIRE — CONDUCTOR',
      title: 'High-Voltage Catenary & Sag Modeling',
      desc: 'Sub-decimeter conductor wire classification and 3D catenary polylines supporting thermal sag modeling, blow-out envelopes, and engineering clearance audits.',
      hRmse: '±2.0 cm',
      vRmse: '±2.5 cm',
      formats: 'LAZ / 3D DWG / GeoPackage',
      qa: 'Span-by-Span Verification',
      link: './projects.html'
    },
    canopy: {
      code: 'ASPRS CLASS 5 // HIGH VEGETATION',
      title: 'Encroaching Canopy & Danger-Tree Analytics',
      desc: 'Automated 3D proximity buffers flag grow-in and fall-in vegetation hazards along utility corridors with prioritized span-level risk tables.',
      hRmse: '±5.0 cm',
      vRmse: '±5.0 cm',
      formats: 'SHP / GeoPackage / KML / CSV',
      qa: 'Clearance Rule Matrix',
      link: './gis.html'
    },
    ground: {
      code: 'ASPRS CLASS 2 // BARE-EARTH GROUND',
      title: 'Hydro-Flattened DTM & Engineering Contours',
      desc: 'Clean bare-earth classification with 3D breaklines, water-body hydro-flattening, and 0.25m–0.50m engineering contours ready for civil design.',
      hRmse: '±3.0 cm',
      vRmse: '±3.0 cm',
      formats: 'GeoTIFF / DEM / LandXML / DWG',
      qa: 'GCP Checkpoints & RMSE',
      link: './3d-mapping.html'
    },
    substation: {
      code: 'ASPRS CLASS 6 / 18 // INFRASTRUCTURE ASSETS',
      title: 'Substation & Corridor As-Built 3D Twins',
      desc: 'Multi-sensor terrestrial and airborne registration fused into clash-free LOD 350–400 parametric models and structured GIS asset inventories.',
      hRmse: '±1.0 cm',
      vRmse: '±1.5 cm',
      formats: 'IFC / E57 / DWG / DGN',
      qa: 'Clash & Topology QA/QC',
      link: './bim.html'
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    const stage = document.getElementById('spatial-hotspot-stage');
    if (!stage) return;

    const buttons = Array.from(stage.querySelectorAll('.spatial-hotspot-btn'));
    const hudCode = document.getElementById('hud-code');
    const hudTitle = document.getElementById('hud-title');
    const hudDesc = document.getElementById('hud-desc');
    const hudH = document.getElementById('hud-h-rmse');
    const hudV = document.getElementById('hud-v-rmse');
    const hudFmt = document.getElementById('hud-formats');
    const hudQa = document.getElementById('hud-qa');
    const hudLink = document.getElementById('hud-link');
    const hudCard = document.getElementById('spatial-hud-card');

    function selectHotspot(key) {
      const info = HOTSPOT_DATA[key] || HOTSPOT_DATA.tower;
      buttons.forEach((b) => {
        const active = b.dataset.hotspot === key;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      if (hudCode) hudCode.textContent = info.code;
      if (hudTitle) hudTitle.textContent = info.title;
      if (hudDesc) hudDesc.textContent = info.desc;
      if (hudH) hudH.textContent = info.hRmse;
      if (hudV) hudV.textContent = info.vRmse;
      if (hudFmt) hudFmt.textContent = info.formats;
      if (hudQa) hudQa.textContent = info.qa;
      if (hudLink) hudLink.setAttribute('href', info.link);

      if (hudCard) {
        hudCard.classList.remove('hud-flash');
        void hudCard.offsetWidth;
        hudCard.classList.add('hud-flash');
      }
    }

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => selectHotspot(btn.dataset.hotspot));
    });

    selectHotspot('tower');
  });
})();
