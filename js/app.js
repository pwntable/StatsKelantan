import { LOCATION_COORDINATES, DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, DISTRICT_PALETTE } from './config.js';
import { ToastManager } from './utils/toast.js';
import { getItemStatusCategory } from './utils/dateParser.js';
import { AKSBDataScraper } from './services/scraper.js';
import { dbCache } from './utils/dbCache.js';
import { OverpassService } from './services/overpassService.js';
import { getFeatureCentroid, calculateFeatureAreaKm2, countGeoJSONVertices, extractBoundaryLatLngs } from './utils/spatial.js';
import { YBService } from './services/ybService.js';
import { ProjectService, MULTI_AGENCY_PROJECTS } from './services/projectService.js';

export class StatsKelantanApp {
  constructor() {
    this.map = null;
    this.currentTileLayer = null;
    this.geojsonLayer = null;
    this.glowLayerGroup = null;
    this.markerLayerGroup = null;
    this.traceLayerGroup = null;
    
    this.currentModule = 'projek'; // 'projek' | 'aduan' | 'yb' | 'agensi'
    this.items = [];
    this.projects = [];
    this.filteredItems = [];
    this.selectedId = null;
    this.currentGeoJSON = null;
    this.datasetSource = 'Local GeoJSON';
    
    this.currentCategory = 'all';
    this.currentTab = 'all';
    this.currentYear = 'all';
    this.isDevMode = false;
    this.isTracing = false;

    this.init();
  }

  getItemStatusCategory(item) {
    return getItemStatusCategory(item);
  }

  getItemYear(item) {
    if (!item) return null;
    const target = item.data ? item.data : item;
    if (target.startDate instanceof Date && !isNaN(target.startDate.getTime())) {
      return target.startDate.getFullYear().toString();
    }
    if (target.tarikhText) {
      const match = target.tarikhText.match(/\b(20\d{2})\b/);
      if (match) return match[1];
    }
    if (target.date) {
      const match = target.date.match(/\b(20\d{2})\b/);
      if (match) return match[1];
    }
    if (target.tenderInfo?.targetCompletion) {
      const match = target.tenderInfo.targetCompletion.match(/\b(20\d{2})\b/);
      if (match) return match[1];
    }
    return null;
  }

  updateYearOptions() {
    const yearSelect = document.getElementById('year-select');
    if (!yearSelect) return;

    const yearsSet = new Set(['2026', '2025', '2024']);
    const checkItems = [...this.items, ...this.projects];
    checkItems.forEach(item => {
      const y = this.getItemYear(item);
      if (y && /^\d{4}$/.test(y)) {
        yearsSet.add(y);
      }
    });

    const sortedYears = Array.from(yearsSet).sort((a, b) => b.localeCompare(a));
    const currentValue = this.currentYear;

    let html = `<option value="all">📅 Semua Tahun</option>`;
    sortedYears.forEach(y => {
      html += `<option value="${y}" ${y === currentValue ? 'selected' : ''}>${y}</option>`;
    });

    yearSelect.innerHTML = html;
  }

  async init() {
    this.initMap();
    this.initEventListeners();

    // Load GIS GeoJSON Boundary via multi-tier fallback pipeline
    await this.loadDistrictGeoJSON();

    // Load YB Profiles, AKSB Scraped Data & Multi-agency Projects
    await YBService.loadData();
    this.items = await AKSBDataScraper.loadAllData();
    this.projects = ProjectService.getAllProjects();
    this.updateYearOptions();

    // Default module setup
    this.switchModule('projek');
  }

  initMap() {
    this.map = L.map('map', {
      center: DEFAULT_MAP_CENTER,
      zoom: DEFAULT_MAP_ZOOM,
      zoomControl: false
    });

    L.control.zoom({ position: 'bottomright' }).addTo(this.map);
    L.control.scale({ position: 'bottomright', imperial: false }).addTo(this.map);

    this.switchBasemap('dark');
    this.glowLayerGroup = L.layerGroup().addTo(this.map);
    this.markerLayerGroup = L.layerGroup().addTo(this.map);
    this.traceLayerGroup = L.layerGroup().addTo(this.map);
    this.initPartyLegendControl();
  }

  switchBasemap(type) {
    if (this.currentTileLayer) this.map.removeLayer(this.currentTileLayer);
    
    const urls = {
      dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      street: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
    };

    this.currentTileLayer = L.tileLayer(urls[type], { maxZoom: 19 }).addTo(this.map);

    document.querySelectorAll('.basemap-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.basemap === type);
    });
  }

  /**
   * Multi-Step Data Loading Pipeline:
   * Step 1: kelantan_districts.geojson
   * Step 2: kelantan.geojson
   * Step 3: IndexedDB Cache (7 days expiry check)
   * Step 4: OpenStreetMap Overpass API (Relation 2108442)
   */
  async loadDistrictGeoJSON() {
    try {
      const res = await fetch('./data/kelantan_districts.geojson');
      if (res.ok) {
        const geojson = await res.json();
        this.datasetSource = 'Local kelantan_districts.geojson';
        this.currentGeoJSON = geojson;
        this.renderDistricts(geojson);
        return;
      }
    } catch (e) {
      console.warn('Local kelantan_districts.geojson not found...');
    }

    try {
      const res = await fetch('./data/kelantan.geojson');
      if (res.ok) {
        const geojson = await res.json();
        this.datasetSource = 'Local kelantan.geojson';
        this.currentGeoJSON = geojson;
        this.renderDistricts(geojson);
        return;
      }
    } catch (e) {
      console.warn('Local kelantan.geojson not found...');
    }

    const cachedRecord = await dbCache.getCache('kelantan_boundaries');
    if (cachedRecord && cachedRecord.geojsonData) {
      ToastManager.show('Sempadan GIS dimuatkan dari IndexedDB Cache.', 'info');
      this.datasetSource = `IndexedDB Cache (${cachedRecord.sourceUrl})`;
      this.currentGeoJSON = cachedRecord.geojsonData;
      this.renderDistricts(cachedRecord.geojsonData);
      return;
    }

    ToastManager.show('Memuatkan sempadan rasmi dari OpenStreetMap Overpass API...', 'info');
    const overpassGeoJSON = await OverpassService.fetchKelantanBoundaries();
    if (overpassGeoJSON) {
      this.datasetSource = 'OSM Overpass API';
      this.currentGeoJSON = overpassGeoJSON;
      await dbCache.setCache('kelantan_boundaries', overpassGeoJSON, 'districts', 'OSM Overpass API');
      this.renderDistricts(overpassGeoJSON);
      return;
    }

    ToastManager.show('Gagal memuatkan sempadan GIS. Sila periksa sambungan internet.', 'warning');
  }

  /**
   * Dual-Layer Cartographic Polygon Rendering:
   * Layer 1 (Glow Layer): Stroke #00ffff (cyan), 4px, Fill opacity 0.22
   * Layer 2 (Inner Layer): White border 1.5px, smoothFactor 0, noClip true
   */
  renderDistricts(geojson) {
    if (this.geojsonLayer) this.map.removeLayer(this.geojsonLayer);
    if (this.glowLayerGroup) this.glowLayerGroup.clearLayers();

    this.currentGeoJSON = geojson;
    this.updateDevModeHUD();

    const getDistrictName = (props) => {
      return props.name || props.NAME_2 || props.ADM2_EN || props.tags?.name || props.district_name || 'Jajahan';
    };

    L.geoJSON(geojson, {
      smoothFactor: 0,
      noClip: true,
      style: () => ({
        color: '#00ffff',
        weight: 4,
        opacity: 0.7,
        fillColor: '#00ffff',
        fillOpacity: 0.12
      })
    }).addTo(this.glowLayerGroup);

    this.geojsonLayer = L.geoJSON(geojson, {
      smoothFactor: 0,
      noClip: true,
      style: (feature, index) => {
        const dName = getDistrictName(feature.properties);
        if (this.currentModule === 'yb') {
          const partyInfo = YBService.getDistrictPartyInfo(dName);
          return {
            color: '#ffffff',
            weight: 2,
            opacity: 0.95,
            fillColor: partyInfo.color,
            fillOpacity: 0.55
          };
        }

        const paletteColor = DISTRICT_PALETTE[index % DISTRICT_PALETTE.length] || '#2563EB';

        return {
          color: '#ffffff',
          weight: 1.5,
          opacity: 0.9,
          fillColor: paletteColor,
          fillOpacity: 0.35
        };
      },
      onEachFeature: (feature, layer) => {
        const dName = getDistrictName(feature.properties);
        const areaKm2 = calculateFeatureAreaKm2(feature);

        const tooltip = L.tooltip({
          permanent: true,
          direction: 'center',
          className: 'district-label-tooltip'
        }).setContent(dName.toUpperCase());
        
        layer.bindTooltip(tooltip);

        layer.on('mouseover', (e) => {
          e.target.setStyle({
            color: '#ffffff',
            weight: 3,
            fillOpacity: 0.75
          });
        });

        layer.on('mouseout', (e) => {
          this.geojsonLayer.resetStyle(e.target);
        });

        layer.on('click', () => {
          this.selectDistrictFeature(feature, layer, dName, areaKm2);
        });
      }
    }).addTo(this.map);

    this.updateMapPolygonStyles();
  }

  selectDistrictFeature(feature, layer, dName, areaKm2) {
    document.getElementById('search-input').value = dName;
    this.applyFilters();
    this.map.fitBounds(layer.getBounds());

    const constituency = YBService.getConstituencyByDistrict(dName);

    layer.bindPopup(`
      <div class="popup-box">
        <div class="popup-header-row">
          <span class="card-jajahan-badge">${dName}</span>
          <span class="card-status-badge status-selesai">SEMPADAN RASMI</span>
        </div>
        <div class="popup-title">Jajahan ${dName}</div>
        
        <div class="popup-meta-grid">
          <div class="popup-meta-item">
            <span class="label">Anggaran Keluasan:</span>
            <span class="val">${areaKm2} km²</span>
          </div>
          <div class="popup-meta-item">
            <span class="label">Wakil Rakyat (MP):</span>
            <span class="val" style="color:#00e5ff;">${constituency?.parliament?.mp?.name || 'N/A'}</span>
          </div>
        </div>
        
        <div style="margin-top:8px; padding-top:6px; border-top:1px solid rgba(255,255,255,0.1); font-size:11px;">
          <a href="#" onclick="app.switchModule('yb'); document.getElementById('search-input').value='${dName}'; app.applyFilters(); return false;" style="color:#fbbf24; text-decoration:none; font-weight:800;">
            <i class="fa-solid fa-user-tie"></i> Lihat Profile YB & Hubungi Pejabat Khidmat
          </a>
        </div>
      </div>
    `).openPopup();
  }

  switchModule(mod) {
    this.currentModule = mod;
    document.querySelectorAll('.mod-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mod === mod);
    });

    const titleMap = {
      projek: 'Senarai Projek & Tender Hub',
      aduan: 'Senarai Aduan & Incident Feed',
      yb: 'Direktori & Scorecard YB Kelantan',
      agensi: 'Direktori Agensi Kerajaan'
    };
    const titleEl = document.getElementById('section-title-label');
    if (titleEl) titleEl.textContent = titleMap[mod] || 'Senarai Rekod';

    // Dynamic Category Dropdown & Status Tabs Visibility Toggle
    const catSelect = document.getElementById('category-select');
    const statusTabs = document.querySelector('.status-tabs');

    if (mod === 'yb') {
      if (catSelect) {
        catSelect.innerHTML = `
          <option value="all">🌐 Semua YB (Parlimen & ADUN)</option>
          <option value="parlimen">🏛️ Parlimen sahaja (14 Kerusi)</option>
          <option value="dun">🗳️ ADUN sahaja (45 Kerusi)</option>
        `;
        this.currentCategory = 'all';
      }
      if (statusTabs) {
        statusTabs.style.display = 'none';
      }
    } else {
      if (catSelect) {
        catSelect.innerHTML = `
          <option value="all">🌐 Semua Sektor Pembangunan</option>
          <option value="rail">🚆 ECRL & Rel Pengangkutan</option>
          <option value="road">🛣️ Jalan Raya & Jambatan (JKR)</option>
          <option value="water">💧 Bekalan Air (AKSB / SPAN)</option>
          <option value="flood">🌊 Tebat Banjir & Sungai (JPS)</option>
          <option value="building">🏛️ Infrastruktur PBT & Awam</option>
        `;
        this.currentCategory = 'all';
      }
      if (statusTabs) {
        statusTabs.style.display = 'flex';
      }
    }

    this.updateMapPolygonStyles();
    this.applyFilters();
  }

  initPartyLegendControl() {
    this.partyLegendControl = L.control({ position: 'bottomleft' });
    this.partyLegendControl.onAdd = () => {
      const div = L.DomUtil.create('div', 'party-map-legend');
      div.style.display = 'none';
      div.innerHTML = `
        <div class="party-legend-title"><i class="fa-solid fa-flag"></i> Parti Ahli Parlimen</div>
        <div class="party-legend-items">
          <div class="party-legend-item"><span class="legend-color-dot" style="background:#16A34A;"></span> PAS</div>
          <div class="party-legend-item"><span class="legend-color-dot" style="background:#E11D48;"></span> BERSATU</div>
          <div class="party-legend-item"><span class="legend-color-dot" style="background:#F97316;"></span> AMANAH</div>
          <div class="party-legend-item"><span class="legend-color-dot" style="background:#1D4ED8;"></span> UMNO</div>
          <div class="party-legend-item"><span class="legend-color-dot" style="background:#6B7280;"></span> BEBAS</div>
        </div>
      `;
      return div;
    };
    this.partyLegendControl.addTo(this.map);
  }

  togglePartyLegendControl() {
    const legendEl = document.querySelector('.party-map-legend');
    if (legendEl) {
      legendEl.style.display = this.currentModule === 'yb' ? 'block' : 'none';
    }
  }

  updateMapPolygonStyles() {
    if (!this.geojsonLayer) return;

    const getDistrictName = (props) => {
      return props.name || props.NAME_2 || props.ADM2_EN || props.tags?.name || props.district_name || 'Jajahan';
    };

    this.geojsonLayer.eachLayer(layer => {
      if (!layer.feature) return;
      const dName = getDistrictName(layer.feature.properties);
      
      this.geojsonLayer.resetStyle(layer);

      if (layer.getTooltip()) {
        if (this.currentModule === 'yb') {
          const partyInfo = YBService.getDistrictPartyInfo(dName);
          const tooltipContent = `<div style="text-align:center;"><strong style="font-size:11px; letter-spacing:0.5px;">${dName.toUpperCase()}</strong><br/><span style="background:${partyInfo.color}; color:#ffffff; padding:1px 6px; border-radius:4px; font-size:10px; font-weight:800; display:inline-block; margin-top:2px;">${partyInfo.party}</span></div>`;
          layer.getTooltip().setContent(tooltipContent);
        } else {
          layer.getTooltip().setContent(dName.toUpperCase());
        }
      }
    });

    this.togglePartyLegendControl();
  }

  applyFilters() {
    const search = document.getElementById('search-input').value.toLowerCase();

    if (this.currentModule === 'projek') {
      this.filteredItems = this.projects.filter(p => {
        if (this.currentCategory !== 'all' && p.category !== this.currentCategory) return false;
        if (search) {
          return p.title.toLowerCase().includes(search) || 
                 p.district.toLowerCase().includes(search) ||
                 p.leadAgency.toLowerCase().includes(search) ||
                 (p.tenderInfo?.awardedTo && p.tenderInfo.awardedTo.toLowerCase().includes(search));
        }
        return true;
      });
    } else if (this.currentModule === 'aduan') {
      this.filteredItems = this.items.filter(item => {
        if (this.currentTab !== 'all') {
          const statusCat = this.getItemStatusCategory(item);
          if (this.currentTab !== statusCat) return false;
        }
        if (search) {
          return item.title.toLowerCase().includes(search) ||
                 item.jajahan.toLowerCase().includes(search) ||
                 item.kawasanTerlibat.toLowerCase().includes(search);
        }
        return true;
      });
    } else if (this.currentModule === 'yb') {
      const allParl = YBService.getAllParliaments();
      const allDun = YBService.getAllDUNs();

      let combined = [];
      if (this.currentCategory === 'parlimen') {
        combined = allParl.map(p => ({ type: 'parliament', data: p }));
      } else if (this.currentCategory === 'dun') {
        combined = allDun.map(d => ({ type: 'dun', data: d }));
      } else {
        combined = [
          ...allParl.map(p => ({ type: 'parliament', data: p })),
          ...allDun.map(d => ({ type: 'dun', data: d }))
        ];
      }

      if (search) {
        combined = combined.filter(c => {
          const d = c.data;
          const name = c.type === 'parliament' ? d.mp.name : d.adun.name;
          const seatName = d.name;
          const code = d.code;
          const party = c.type === 'parliament' ? d.mp.party : d.adun.party;

          return name.toLowerCase().includes(search) || 
                 seatName.toLowerCase().includes(search) ||
                 code.toLowerCase().includes(search) ||
                 party.toLowerCase().includes(search);
        });
      }
      this.filteredItems = combined;
    } else if (this.currentModule === 'agensi') {
      const agencies = [
        { name: 'Pejabat Setiausaha Kerajaan Negeri Kelantan (SUK)', category: 'Pentadbiran Negeri', projectsCount: 15, issuesCount: 2, url: 'https://www.kelantan.gov.my/' },
        { name: 'Air Kelantan Sdn Bhd (AKSB)', category: 'Bekalan Air', projectsCount: 12, issuesCount: this.items.length, url: 'https://airkelantan.com.my/' },
        { name: 'JKR Negeri Kelantan', category: 'Jalan Raya & Infrastruktur', projectsCount: 18, issuesCount: 5, url: 'https://kelantan.jkr.gov.my/' },
        { name: 'JPS Negeri Kelantan', category: 'Pengairan & Tebat Banjir', projectsCount: 8, issuesCount: 2, url: 'https://jps.kelantan.gov.my/' },
        { name: 'MPKB-BRI (Kota Bharu)', category: 'Pihak Berkuasa Tempatan', projectsCount: 14, issuesCount: 4, url: 'https://mpkb.kelantan.gov.my/' },
        { name: 'Malaysia Rail Link (MRL / ECRL)', category: 'Rel Pengangkutan Persekutuan', projectsCount: 4, issuesCount: 0, url: 'https://www.mrl.com.my/' },
        { name: 'Perbadanan Kemajuan Iktisad Kelantan (PKINK)', category: 'Pelaburan & Ekonomi', projectsCount: 9, issuesCount: 1, url: 'https://www.pkink.gov.my/' }
      ];
      this.filteredItems = agencies.filter(a => !search || a.name.toLowerCase().includes(search) || a.category.toLowerCase().includes(search));
    }

    if (this.currentYear !== 'all' && this.currentModule !== 'yb' && this.currentModule !== 'agensi') {
      this.filteredItems = this.filteredItems.filter(item => {
        const y = this.getItemYear(item);
        return !y || y === this.currentYear;
      });
    }

    this.renderSidebarList();
    this.renderMapMarkers();
    this.updateMetrics();
  }

  handleYBImageError(img, repName, partyColorHex) {
    if (!img) return;
    const currentSrc = img.src || '';

    if (currentSrc.endsWith('.jpg')) {
      img.src = currentSrc.replace(/\.jpg$/, '.png');
    } else if (currentSrc.endsWith('.png')) {
      img.src = currentSrc.replace(/\.png$/, '.PNG');
    } else if (currentSrc.endsWith('.PNG')) {
      img.src = currentSrc.replace(/\.PNG$/, '.jpeg');
    } else {
      const encodedName = encodeURIComponent(repName || 'YB');
      const bg = (partyColorHex || '16A34A').replace('#', '');
      img.src = `https://ui-avatars.com/api/?name=${encodedName}&background=${bg}&color=fff`;
      img.onerror = null;
    }
  }

  renderSidebarList() {
    const container = document.getElementById('notice-list-container');
    if (!container) return;

    const countBadge = document.getElementById('notice-count-badge');
    if (countBadge) {
      countBadge.textContent = this.filteredItems.length;
    }

    if (this.filteredItems.length === 0) {
      container.innerHTML = `<div style="text-align: center; padding: 40px 20px; color: var(--text-muted);">
        <i class="fa-solid fa-folder-open" style="font-size: 32px; margin-bottom: 10px;"></i>
        <p>Tiada rekod dijumpai untuk modul ${this.currentModule}.</p>
      </div>`;
      return;
    }

    if (this.currentModule === 'yb') {
      container.innerHTML = this.filteredItems.map(item => {
        const d = item.data;
        const isParl = item.type === 'parliament';
        const yb = isParl ? d.mp : d.adun;
        const seatLabel = isParl ? `PARLIMEN ${d.code} ${d.name.toUpperCase()}` : `DUN ${d.code} ${d.name.toUpperCase()}`;
        const isSelected = d.code === this.selectedId ? 'selected' : '';
        const safeName = (yb.name || '').replace(/'/g, "\\'");

        return `
          <div class="yb-card ${isSelected}" onclick="app.selectYB('${d.code}', '${item.type}')">
            <div class="card-top">
              <span class="card-jajahan-badge">${seatLabel}</span>
              <span class="yb-party-badge" style="background: ${yb.partyBadgeColor}">${yb.party}</span>
            </div>

            <div class="yb-header-row">
              <img src="${yb.photoUrl}" class="yb-avatar" alt="${yb.name}" onerror="app.handleYBImageError(this, '${safeName}', '${yb.partyBadgeColor}')">
              <div class="yb-info-text">
                <h3>${yb.name}</h3>
                <div class="yb-title-sub">${yb.title}</div>
              </div>
            </div>

            <a href="${yb.mapUrl}" target="_blank" rel="noopener" onclick="event.stopPropagation();" class="yb-office-box" title="Buka Petunjuk Arah Google Maps ke ${yb.name}">
              <div class="yb-office-header">
                <span><i class="fa-solid fa-map-location-dot" style="color:var(--accent-cyan); margin-right:4px;"></i> <strong>Pejabat Khidmat:</strong></span>
                <span class="yb-maps-badge"><i class="fa-solid fa-arrow-up-right-from-square"></i> Google Maps</span>
              </div>
              <div class="yb-office-address">${yb.officeAddress}</div>
            </a>

            <div class="yb-contact-grid" onclick="event.stopPropagation();">
              <a href="${yb.whatsapp}" target="_blank" rel="noopener" class="yb-btn-touch yb-btn-whatsapp">
                <i class="fa-brands fa-whatsapp"></i> WhatsApp
              </a>
              ${yb.parlimenUrl ? `
              <a href="${yb.parlimenUrl}" target="_blank" rel="noopener" class="yb-btn-touch" style="background:rgba(2,132,199,0.2); color:#38bdf8; border:1px solid rgba(56,189,248,0.4);" title="Buka Profil Rasmi Web Parlimen">
                <i class="fa-solid fa-building-columns"></i> Web Parlimen
              </a>` : ''}
              ${yb.phone ? `
              <a href="tel:${yb.phone.replace(/[^+\d]/g, '')}" class="yb-btn-touch yb-btn-phone">
                <i class="fa-solid fa-phone"></i> Call
              </a>` : `
              <a href="mailto:${yb.email}" class="yb-btn-touch yb-btn-phone" style="font-size:10px;">
                <i class="fa-solid fa-envelope"></i> Emel
              </a>`}
            </div>

            <div class="yb-social-bar" onclick="event.stopPropagation();">
              <span style="font-size:10px; color:var(--text-muted); font-weight:700; align-self:center; margin-right:4px;">Media Sosial:</span>
              ${yb.social?.facebook ? `<a href="${yb.social.facebook}" target="_blank" rel="noopener" class="yb-social-icon" title="Facebook"><i class="fa-brands fa-facebook-f"></i></a>` : ''}
              ${yb.social?.instagram ? `<a href="${yb.social.instagram}" target="_blank" rel="noopener" class="yb-social-icon" title="Instagram"><i class="fa-brands fa-instagram"></i></a>` : ''}
              ${yb.social?.tiktok ? `<a href="${yb.social.tiktok}" target="_blank" rel="noopener" class="yb-social-icon" title="TikTok"><i class="fa-brands fa-tiktok"></i></a>` : ''}
              ${yb.social?.xTwitter ? `<a href="${yb.social.xTwitter}" target="_blank" rel="noopener" class="yb-social-icon" title="X (Twitter)"><i class="fa-brands fa-x-twitter"></i></a>` : ''}
              ${yb.social?.youtube ? `<a href="${yb.social.youtube}" target="_blank" rel="noopener" class="yb-social-icon" title="YouTube"><i class="fa-brands fa-youtube"></i></a>` : ''}
            </div>
          </div>
        `;
      }).join('');
      return;
    }

    if (this.currentModule === 'projek') {
      container.innerHTML = this.filteredItems.map(p => {
        const valFormatted = p.tenderInfo?.valueMYR ? `RM ${(p.tenderInfo.valueMYR / 1000000).toFixed(1)}M` : 'N/A';
        const isSelected = p.id === this.selectedId ? 'selected' : '';

        return `
          <div class="notice-card cat-${p.category} ${isSelected}" onclick="app.selectProject('${p.id}')">
            <div class="card-top">
              <span class="card-jajahan-badge">${p.district}</span>
              <span class="card-status-badge status-selesai">${p.status.toUpperCase()}</span>
            </div>

            <div class="card-title">${p.title}</div>

            <div class="card-meta-row" style="margin-top:6px;">
              <i class="fa-solid fa-landmark" style="color:var(--accent-cyan);"></i>
              <span>Agensi: <strong>${p.leadAgency}</strong></span>
            </div>

            <div class="card-meta-row">
              <i class="fa-solid fa-chart-line"></i>
              <div style="flex:1;">
                <span style="color:var(--text-secondary);">Kemajuan Fizikal:</span>
                <span style="color:var(--accent-cyan); font-weight:800;">${p.progressPercent}%</span>
              </div>
              <div class="progress-bar-container">
                <div class="progress-bar-fill" style="width: ${p.progressPercent}%;"></div>
              </div>
            </div>

            <div class="card-meta-row" style="margin-top:6px; justify-content:space-between; border-top:1px solid rgba(255,255,255,0.06); padding-top:6px;">
              <span class="tender-value-badge">Nilai Tender: ${valFormatted}</span>
              <span style="font-size:10px; color:var(--text-muted);">Sasaran Siap: ${p.tenderInfo?.targetCompletion}</span>
            </div>

            <div class="project-actions-row">
              ${p.referenceUrl ? `
                <a href="${p.referenceUrl}" target="_blank" rel="noopener" onclick="event.stopPropagation();" class="project-btn project-btn-ref">
                  <i class="fa-solid fa-arrow-up-right-from-square"></i> Portal Rasmi Agensi
                </a>
              ` : ''}
              ${p.mapUrl ? `
                <a href="${p.mapUrl}" target="_blank" rel="noopener" onclick="event.stopPropagation();" class="project-btn project-btn-map">
                  <i class="fa-solid fa-map-location-dot"></i> Google Maps
                </a>
              ` : ''}
            </div>
          </div>
        `;
      }).join('');
      return;
    }

    if (this.currentModule === 'agensi') {
      container.innerHTML = this.filteredItems.map(a => `
        <div class="notice-card">
          <div class="card-top">
            <span class="card-jajahan-badge">${a.category}</span>
            <span class="card-status-badge status-selesai">AKTIF</span>
          </div>
          <div class="card-title">${a.name}</div>
          <div class="card-meta-row" style="margin-top:8px;">
            <i class="fa-solid fa-diagram-project"></i>
            <span>Projek Pembangunan: <strong>${a.projectsCount} Projek</strong></span>
          </div>
          <div class="card-meta-row">
            <i class="fa-solid fa-triangle-exclamation"></i>
            <span>Laporan Aduan: <strong>${a.issuesCount} Rekod</strong></span>
          </div>
          <div class="project-actions-row">
            <a href="${a.url}" target="_blank" rel="noopener" class="project-btn project-btn-ref">
              <i class="fa-solid fa-arrow-up-right-from-square"></i> Portal Rasmi Agensi
            </a>
          </div>
        </div>
      `).join('');
      return;
    }

    // Default: 'aduan' (AKSB & Incident feed)
    container.innerHTML = this.filteredItems.map(item => {
      const isSelected = item.id === this.selectedId ? 'selected' : '';
      const statusClass = item.status.includes('Tindakan') ? 'status-tindakan' : 'status-selesai';

      return `
        <div class="notice-card cat-${item.categorySlug} ${isSelected}" onclick="app.selectNotice('${item.id}')">
          <div class="card-top">
            <span class="card-jajahan-badge">${item.jajahan}</span>
            <span class="card-status-badge ${statusClass}">${item.status}</span>
          </div>
          <div class="card-title">${item.title}</div>
          <div class="card-meta-row">
            <i class="fa-regular fa-calendar"></i>
            <span>${item.tarikhText || (item.day + ' ' + item.month)}</span>
          </div>
          ${item.akaun > 0 ? `
            <div class="card-meta-row">
              <i class="fa-solid fa-users"></i>
              <span>${item.akaun.toLocaleString()} Akaun Terlibat</span>
            </div>
          ` : ''}
          <div class="card-kawasan-preview">${item.kawasanTerlibat || item.lokasi}</div>
        </div>
      `;
    }).join('');
  }

  selectProject(id, zoomMap = true) {
    this.selectedId = id;
    this.renderSidebarList();

    const p = this.projects.find(x => x.id === id);
    const marker = this.markersById ? this.markersById[id] : null;

    if (p && zoomMap) {
      let coords = p.coordinates;
      if (marker) coords = marker.getLatLng();
      if (coords) {
        this.map.flyTo(coords, 14, { duration: 1.2 });
      }
    }

    if (marker) {
      marker.openPopup();
    }
  }

  selectYB(code, type, zoomMap = true) {
    this.selectedId = code;
    this.renderSidebarList();

    const marker = this.markersById ? this.markersById[code] : null;

    let coords = null;
    if (marker) {
      coords = marker.getLatLng();
    } else {
      const allP = YBService.getAllParliaments();
      const allD = YBService.getAllDUNs();
      const found = [...allP, ...allD].find(x => x.code === code);
      if (found) coords = found.coordinates;
    }

    if (coords && zoomMap) {
      this.map.flyTo(coords, 13, { duration: 1.2 });
    }

    if (marker) {
      marker.openPopup();
    }
  }

  selectNotice(id, zoomMap = true) {
    this.selectedId = id;
    const item = this.items.find(i => i.id === id);

    this.renderSidebarList();

    const marker = this.markersById ? this.markersById[id] : null;

    if (item && zoomMap) {
      let coords = null;
      if (marker) {
        coords = marker.getLatLng();
      } else {
        for (const [key, locCoords] of Object.entries(LOCATION_COORDINATES)) {
          if (item.lokasi?.includes(key) || item.kawasanTerlibat?.includes(key) || item.jajahan?.includes(key)) {
            coords = locCoords;
            break;
          }
        }
        if (!coords) coords = LOCATION_COORDINATES[item.jajahan] || DEFAULT_MAP_CENTER;
      }

      this.map.flyTo(coords, 16, { duration: 1.2 });
    }

    if (marker) {
      marker.openPopup();
    }
  }

  renderMapMarkers() {
    this.markerLayerGroup.clearLayers();
    this.markersById = {};

    if (this.currentModule === 'yb') {
      this.filteredItems.forEach(item => {
        const d = item.data;
        const isParl = item.type === 'parliament';
        const yb = isParl ? d.mp : d.adun;
        const coords = d.coordinates || [6.1254, 102.2381];

        const marker = L.circleMarker(coords, {
          radius: isParl ? 9 : 7,
          fillColor: yb.partyBadgeColor || '#00e5ff',
          color: '#ffffff',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.9
        }).addTo(this.markerLayerGroup);

        this.markersById[d.code] = marker;

        marker.on('click', () => {
          this.selectYB(d.code, item.type, false);
        });

        marker.bindPopup(`
          <div class="popup-box" style="min-width: 280px;">
            <div class="popup-header-row">
              <span class="card-jajahan-badge">${isParl ? 'PARLIMEN' : 'DUN'} ${d.code}</span>
              <span class="yb-party-badge" style="background:${yb.partyBadgeColor}">${yb.party}</span>
            </div>
            <div style="display:flex; gap:10px; align-items:center; margin-top:6px;">
              <img src="${yb.photoUrl}" style="width:38px; height:38px; border-radius:50%; border:2px solid var(--accent-cyan); object-fit:cover;" alt="${yb.name}" onerror="app.handleYBImageError(this, '${(yb.name || '').replace(/'/g, "\\'")}', '${yb.partyBadgeColor || '#16A34A'}')">
              <div>
                <div class="popup-title" style="margin:0; font-size:13px; font-weight:800;">${yb.name}</div>
                <div style="font-size:10px; color:var(--text-secondary);">${yb.title}</div>
              </div>
            </div>

            <div class="yb-profile-grid" style="margin-top:8px; margin-bottom:8px;">
              <div class="yb-profile-row"><span class="yb-profile-label">Nama</span><span class="yb-profile-value">${yb.name}</span></div>
              <div class="yb-profile-row"><span class="yb-profile-label">${isParl ? 'Parlimen' : 'DUN'}</span><span class="yb-profile-value">${d.code} (${d.name})</span></div>
              <div class="yb-profile-row"><span class="yb-profile-label">Negeri</span><span class="yb-profile-value">Kelantan</span></div>
              <div class="yb-profile-row"><span class="yb-profile-label">No. Telefon</span><span class="yb-profile-value">${yb.phone || '-'}</span></div>
              <div class="yb-profile-row"><span class="yb-profile-label">Email</span><span class="yb-profile-value">${yb.email || '-'}</span></div>
              <div class="yb-profile-row"><span class="yb-profile-label">Surat-menyurat</span><span class="yb-profile-value">${yb.officeAddress}</span></div>
            </div>

            <div style="margin-top:8px; display:flex; gap:6px; flex-wrap:wrap;">
              <a href="${yb.mapUrl}" target="_blank" rel="noopener" style="font-size:10px; padding:4px 8px; background:var(--accent-cyan); color:#000; font-weight:700; border-radius:4px; text-decoration:none;">
                <i class="fa-solid fa-arrow-up-right-from-square"></i> Google Maps
              </a>
              <a href="${yb.whatsapp}" target="_blank" rel="noopener" style="font-size:10px; padding:4px 8px; background:#25D366; color:#000; font-weight:700; border-radius:4px; text-decoration:none;">
                <i class="fa-brands fa-whatsapp"></i> WhatsApp
              </a>
              ${yb.parlimenUrl ? `
              <a href="${yb.parlimenUrl}" target="_blank" rel="noopener" style="font-size:10px; padding:4px 8px; background:rgba(2,132,199,0.8); color:#fff; font-weight:700; border-radius:4px; text-decoration:none;" title="Buka Profil Rasmi Web Parlimen">
                <i class="fa-solid fa-building-columns"></i> Web Parlimen
              </a>` : ''}
            </div>
          </div>
        `);
      });
      return;
    } else if (this.currentModule === 'projek') {
      MULTI_AGENCY_PROJECTS.forEach(p => {
        if (p.coordinates) {
          const marker = L.circleMarker(p.coordinates, {
            radius: 8,
            fillColor: '#00e5ff',
            color: '#ffffff',
            weight: 2,
            opacity: 1,
            fillOpacity: 0.9
          }).addTo(this.markerLayerGroup);

          this.markersById[p.id] = marker;

          marker.on('click', () => {
            this.selectProject(p.id, false);
          });

          marker.bindPopup(`
            <div class="popup-box">
              <div class="popup-header-row">
                <span class="card-jajahan-badge">${p.district}</span>
                <span class="card-status-badge status-selesai">${p.status.toUpperCase()}</span>
              </div>
              <div class="popup-title">${p.title}</div>
              <div class="popup-meta-grid">
                <div class="popup-meta-item">
                  <span class="label">Agensi Pelaksana:</span>
                  <span class="val" style="color:var(--accent-cyan);">${p.leadAgency}</span>
                </div>
                <div class="popup-meta-item">
                  <span class="label">Nilai Tender:</span>
                  <span class="val">RM ${(p.tenderInfo?.valueMYR / 1000000).toFixed(1)}M</span>
                </div>
                <div class="popup-meta-item">
                  <span class="label">Kemajuan Fizikal:</span>
                  <span class="val" style="color:var(--accent-cyan);">${p.progressPercent}%</span>
                </div>
                <div class="popup-meta-item">
                  <span class="label">Sasaran Siap:</span>
                  <span class="val">${p.tenderInfo?.targetCompletion}</span>
                </div>
              </div>

              ${p.description ? `
                <div class="popup-detail-box">
                  <div class="popup-detail-label"><i class="fa-solid fa-circle-info"></i> Skop & Keterangan Projek:</div>
                  <div class="popup-detail-text">${p.description}</div>
                </div>
              ` : ''}

              <div class="popup-actions-row">
                ${p.referenceUrl ? `
                  <a href="${p.referenceUrl}" target="_blank" rel="noopener" class="popup-btn popup-btn-primary">
                    <i class="fa-solid fa-arrow-up-right-from-square"></i> Portal Rasmi Agensi
                  </a>
                ` : ''}
                ${p.mapUrl ? `
                  <a href="${p.mapUrl}" target="_blank" rel="noopener" class="popup-btn popup-btn-map" style="background:#0284c7; color:#fff;">
                    <i class="fa-solid fa-map-location-dot"></i> Google Maps
                  </a>
                ` : ''}
              </div>
            </div>
          `);
        }
      });
    } else if (this.currentModule === 'aduan') {
      this.filteredItems.forEach(item => {
        let coords = null;
        for (const [key, locCoords] of Object.entries(LOCATION_COORDINATES)) {
          if (item.lokasi?.includes(key) || item.kawasanTerlibat?.includes(key) || item.jajahan?.includes(key)) {
            coords = locCoords;
            break;
          }
        }
        if (!coords) coords = LOCATION_COORDINATES[item.jajahan] || DEFAULT_MAP_CENTER;

        const jitterLat = coords[0] + (Math.random() - 0.5) * 0.03;
        const jitterLng = coords[1] + (Math.random() - 0.5) * 0.03;

        const statusCat = this.getItemStatusCategory(item);
        const isAktif = statusCat === 'aktif';
        let markerColor = isAktif ? '#ef4444' : '#00e5ff';

        const marker = L.circleMarker([jitterLat, jitterLng], {
          radius: isAktif ? 7 : 5,
          fillColor: markerColor,
          color: '#ffffff',
          weight: 1.5,
          opacity: 0.9,
          fillOpacity: 0.8
        }).addTo(this.markerLayerGroup);

        this.markersById[item.id] = marker;

        marker.bindPopup(`
          <div class="popup-box">
            <div class="popup-header-row">
              <span class="card-jajahan-badge">${item.jajahan}</span>
              <span class="card-status-badge ${isAktif ? 'status-tindakan' : 'status-selesai'}">${item.status}</span>
            </div>
            <div class="popup-title">${item.title}</div>
            <div class="popup-meta-grid">
              <div class="popup-meta-item">
                <span class="label"><i class="fa-regular fa-calendar"></i> Tarikh Notis:</span>
                <span class="val">${item.tarikhText || (item.day + ' ' + item.month)}</span>
              </div>
              <div class="popup-meta-item">
                <span class="label"><i class="fa-solid fa-users"></i> Akaun Terlibat:</span>
                <span class="val">${item.akaun ? item.akaun.toLocaleString() + ' akaun' : 'N/A'}</span>
              </div>
            </div>

            ${(item.kawasanTerlibat || item.lokasi) ? `
              <div class="popup-detail-box">
                <div class="popup-detail-label"><i class="fa-solid fa-location-dot" style="color:var(--accent-cyan);"></i> Kawasan / Loji Terlibat:</div>
                <div class="popup-detail-text">${item.kawasanTerlibat || item.lokasi}</div>
              </div>
            ` : ''}

            ${item.maklumatTambahan ? `
              <div class="popup-detail-box" style="margin-top:6px;">
                <div class="popup-detail-label"><i class="fa-solid fa-circle-info" style="color:#fbbf24;"></i> Maklumat / Keterangan Lanjut:</div>
                <div class="popup-detail-text">${item.maklumatTambahan}</div>
              </div>
            ` : ''}

            <div class="popup-actions-row">
              ${item.link ? `
                <a href="${item.link}" target="_blank" rel="noopener" class="popup-btn popup-btn-primary">
                  <i class="fa-solid fa-arrow-up-right-from-square"></i> Pautan Rasmi AKSB
                </a>
              ` : ''}
              <a href="https://wa.me/60197003003?text=Salam%20AKSB,%20saya%20ingin%20bertanya%20mengenai%20notis%3A%20${encodeURIComponent(item.title)}" target="_blank" rel="noopener" class="popup-btn popup-btn-whatsapp">
                <i class="fa-brands fa-whatsapp"></i> Hotline AKSB
              </a>
            </div>
          </div>
        `);

        marker.on('click', () => this.selectNotice(item.id, false));
      });
    }
  }

  updateMetrics() {
    const totalInvestment = ProjectService.getTotalInvestmentMYR();
    const activeTenders = ProjectService.getActiveTendersCount();
    const activeIncidents = this.items.filter(i => i.categorySlug === 'notis-gangguan' && i.status.includes('Tindakan')).length;

    const elPelaburan = document.getElementById('stat-pelaburan');
    if (elPelaburan) elPelaburan.textContent = `RM ${(totalInvestment / 1000000000).toFixed(2)}B`;

    const elTender = document.getElementById('stat-tender');
    if (elTender) elTender.textContent = activeTenders;

    const elAktif = document.getElementById('stat-aktif');
    if (elAktif) elAktif.textContent = activeIncidents;

    const elYb = document.getElementById('stat-yb');
    if (elYb) elYb.textContent = '59 Kawasan';
  }

  toggleDeveloperMode() {
    this.isDevMode = !this.isDevMode;
    const btn = document.getElementById('btn-dev-mode');
    const panel = document.getElementById('dev-inspector-panel');

    btn.classList.toggle('active', this.isDevMode);
    panel.classList.toggle('active', this.isDevMode);

    if (this.isDevMode) {
      ToastManager.show('Mod Pembangun (GIS Inspector) diaktifkan.', 'info');
      this.updateDevModeHUD();
    } else {
      ToastManager.show('Mod Pembangun dinyahaktifkan.', 'info');
    }
  }

  updateDevModeHUD() {
    if (!this.isDevMode) return;
    const vertices = countGeoJSONVertices(this.currentGeoJSON);
    document.getElementById('dev-hud-source').textContent = this.datasetSource;
    document.getElementById('dev-hud-vertices').textContent = vertices.toLocaleString();
  }

  handleGeoJSONImport(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const geojson = JSON.parse(evt.target.result);
        if (geojson && (geojson.type === 'FeatureCollection' || geojson.type === 'Feature')) {
          this.datasetSource = `Imported File (${file.name})`;
          this.renderDistricts(geojson);
          ToastManager.show(`Fail GeoJSON '${file.name}' berjaya diimport!`, 'success');
        } else {
          ToastManager.show('Format GeoJSON tidak sah.', 'warning');
        }
      } catch (err) {
        ToastManager.show('Gagal membaca fail GeoJSON.', 'warning');
      }
    };
    reader.readAsText(file);
  }

  initEventListeners() {
    // Module Tabs Switcher
    document.querySelectorAll('.mod-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.switchModule(btn.dataset.mod);
      });
    });

    // Search bar input
    document.getElementById('search-input').addEventListener('input', () => this.applyFilters());

    // Category dropdown filter
    document.getElementById('category-select').addEventListener('change', (e) => {
      this.currentCategory = e.target.value;
      this.applyFilters();
    });

    // Year dropdown filter
    const yearSelect = document.getElementById('year-select');
    if (yearSelect) {
      yearSelect.addEventListener('change', (e) => {
        this.currentYear = e.target.value;
        this.applyFilters();
      });
    }

    // Tabs filter
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.currentTab = btn.dataset.tab;
        this.applyFilters();
      });
    });

    // Basemap Switcher
    document.querySelectorAll('.basemap-btn').forEach(btn => {
      btn.addEventListener('click', () => this.switchBasemap(btn.dataset.basemap));
    });

    // Live API Refresh Button
    const btnFetchLive = document.getElementById('btn-fetch-live');
    if (btnFetchLive) {
      btnFetchLive.addEventListener('click', async () => {
        if (btnFetchLive.disabled) return;

        btnFetchLive.disabled = true;
        btnFetchLive.style.opacity = '0.6';
        btnFetchLive.style.cursor = 'not-allowed';
        const originalHTML = btnFetchLive.innerHTML;
        btnFetchLive.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Memuatkan...';

        try {
          this.items = await AKSBDataScraper.loadAllData();
          this.applyFilters();
        } catch (err) {
          console.error('Gagal memuatkan Live API AKSB:', err);
        } finally {
          btnFetchLive.disabled = false;
          btnFetchLive.style.opacity = '1';
          btnFetchLive.style.cursor = 'pointer';
          btnFetchLive.innerHTML = originalHTML;
        }
      });
    }

    // Zoom Kelantan State
    document.getElementById('btn-zoom-kelantan').addEventListener('click', () => {
      this.map.flyTo(DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, { duration: 1.2 });
    });

    // Trace Boundary Button
    document.getElementById('btn-trace-boundary').addEventListener('click', () => {
      if (!this.isTracing) {
        this.isTracing = true;
        ToastManager.show('Menjejak sempadan fizikal Negeri Kelantan...', 'info');
        setTimeout(() => { this.isTracing = false; }, 3000);
      }
    });

    // Dev Mode Button
    document.getElementById('btn-dev-mode').addEventListener('click', () => {
      this.toggleDeveloperMode();
    });

    // Import GeoJSON Button & File Input
    const fileInput = document.getElementById('geojson-file-input');
    document.getElementById('btn-import-geojson').addEventListener('click', () => {
      fileInput.click();
    });
    fileInput.addEventListener('change', (e) => this.handleGeoJSONImport(e));

    // Mobile drawer toggle
    document.getElementById('mobile-sidebar-toggle').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('mobile-open');
    });
  }
}

// Initialize App when DOM ready
export let app;
document.addEventListener('DOMContentLoaded', () => {
  app = new StatsKelantanApp();
  window.app = app;
});
