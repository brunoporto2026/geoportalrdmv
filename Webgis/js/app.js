/**
 * Geo Portal Rio Doce Mais Vida - WebGIS Territorial e Ambiental
 * Core Interactive Application Logic
 */

// Application State
const state = {
  map: null,
  activeBasemap: 'osm',
  basemaps: {},
  layers: {
    municipio: null,
    car: null,
    measure: null,
    highlight: null
  },
  data: {
    municipio: null,
    car: null,
    filteredCarFeatures: []
  },
  thematicMode: 'pas_rl', // 'pas_rl' | 'pas_app' | 'mod_fiscal' | 'num_area' | 'padrao'
  carOpacity: 0.85,
  municipioOpacity: 0.25,
  measureMode: null, // 'distance' | 'area' | null
  measurePoints: [],
  measureLayer: null,
  charts: {
    modFiscal: null,
    faixasRL: null
  },
  tableSort: {
    column: 'pas_rl',
    asc: false
  }
};

// Document Ready
document.addEventListener('DOMContentLoaded', async () => {
  initMap();
  await loadGeoData();
  setupUIEventListeners();
  initCharts();
});

/**
 * Initialize Leaflet Map and Basemaps
 */
function initMap() {
  // Center roughly at Mariana, MG
  state.map = L.map('map', {
    center: [-20.375, -43.415],
    zoom: 11,
    zoomControl: false,
    attributionControl: true
  });

  // Scale control
  L.control.scale({ imperial: false, metric: true, position: 'bottomleft' }).addTo(state.map);

  // Define Tile Providers
  state.basemaps.osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  });

  state.basemaps.esri_sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19,
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
  });

  const esriImagery = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 });
  const esriLabels = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 });
  state.basemaps.esri_hybrid = L.layerGroup([esriImagery, esriLabels]);

  state.basemaps.carto_light = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    maxZoom: 20,
    attribution: '&copy; CartoDB Positron'
  });

  state.basemaps.carto_dark = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    maxZoom: 20,
    attribution: '&copy; CartoDB Dark Matter'
  });

  state.basemaps.topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
    maxZoom: 17,
    attribution: 'Map data: &copy; OpenStreetMap, SRTM | Map style: &copy; OpenTopoMap'
  });

  // Add default basemap
  state.basemaps.osm.addTo(state.map);

  // Group for measurements and highlight
  state.measureLayer = L.featureGroup().addTo(state.map);
  state.layers.highlight = L.featureGroup().addTo(state.map);

  // Map mousemove coordinates
  state.map.on('mousemove', (e) => {
    const lat = e.latlng.lat.toFixed(5);
    const lng = e.latlng.lng.toFixed(5);
    document.getElementById('status-coord').textContent = `${lat}, ${lng}`;
  });

  state.map.on('zoomend', () => {
    document.getElementById('status-zoom').textContent = state.map.getZoom();
  });
}

/**
 * Load GeoJSON data from embedded script or fallback to fetch
 */
async function loadGeoData() {
  try {
    // 1. Municipio Data
    if (window.GEO_DATA_MUNICIPIO) {
      state.data.municipio = window.GEO_DATA_MUNICIPIO;
    } else {
      const res = await fetch('munic_mariana.geojson');
      state.data.municipio = await res.json();
    }

    // 2. CAR Data
    if (window.GEO_DATA_CAR) {
      state.data.car = window.GEO_DATA_CAR;
    } else {
      const res = await fetch('car_passivo_rl_mariana.geojson');
      state.data.car = await res.json();
    }

    state.data.filteredCarFeatures = [...state.data.car.features];

    // Render layers on map
    renderMunicipioLayer();
    renderCarLayer();

    // Fit map bounds to Mariana
    if (state.layers.municipio) {
      state.map.fitBounds(state.layers.municipio.getBounds(), { padding: [20, 20] });
    }

    // Update UI counters and table
    updateStatsSummary();
    renderDataTable();
    updateLegend();
    setupSearchAutocomplete();

  } catch (err) {
    console.error('Erro ao carregar dados geográficos:', err);
    alert('Erro ao carregar arquivos GeoJSON. Verifique se os arquivos estão na pasta correta.');
  }
}

/**
 * Render Boundary of Mariana Layer
 */
function renderMunicipioLayer() {
  if (state.layers.municipio) {
    state.map.removeLayer(state.layers.municipio);
  }

  state.layers.municipio = L.geoJSON(state.data.municipio, {
    style: {
      color: '#0284c7',
      weight: 2.5,
      dashArray: '6, 6',
      fillColor: '#0284c7',
      fillOpacity: state.municipioOpacity
    },
    onEachFeature: (feature, layer) => {
      const p = feature.properties || {};
      const popupHtml = `
        <div style="padding: 10px;">
          <h4 style="font-weight: 700; color: #0284c7; margin-bottom: 5px; font-size: 14px;">
            <i class="fa-solid fa-landmark"></i> Município de ${p.nome || 'Mariana'}
          </h4>
          <p style="font-size: 12px; color: #475569; margin: 2px 0;"><strong>Código IBGE:</strong> ${p.geocodigo || '3140001'}</p>
          <p style="font-size: 12px; color: #475569; margin: 2px 0;"><strong>Área Territorial:</strong> ${Number(p.area || 1193.86).toLocaleString('pt-BR')} km²</p>
          <p style="font-size: 12px; color: #475569; margin: 2px 0;"><strong>Fundação:</strong> ${p.anoderefer || '1711'}</p>
          <p style="font-size: 12px; color: #475569; margin: 2px 0;"><strong>Gentílico:</strong> ${p.adpatrio || 'Marianense'}</p>
        </div>
      `;
      layer.bindPopup(popupHtml);
    }
  }).addTo(state.map);
}

/**
 * Thematic Styling Helpers for CAR Layer
 */
const THEMATIC_CONFIGS = {
  pas_rl: {
    title: 'Passivo de Reserva Legal (ha)',
    bins: [
      { max: 1, color: '#fef08a', label: 'Até 1,0 ha' },
      { max: 5, color: '#f97316', label: '1,0 a 5,0 ha' },
      { max: 15, color: '#ef4444', label: '5,0 a 15,0 ha' },
      { max: 50, color: '#b91c1c', label: '15,0 a 50,0 ha' },
      { max: Infinity, color: '#7f1d1d', label: 'Acima de 50,0 ha' }
    ],
    getValue: (p) => Number(p.pas_rl) || 0
  },
  pas_app: {
    title: 'Passivo de APP (ha)',
    bins: [
      { max: 0.0001, color: '#e2e8f0', label: 'Sem Passivo APP' },
      { max: 1, color: '#67e8f9', label: 'Até 1,0 ha' },
      { max: 3, color: '#0284c7', label: '1,0 a 3,0 ha' },
      { max: Infinity, color: '#1e3a8a', label: 'Acima de 3,0 ha' }
    ],
    getValue: (p) => Number(p.pas_app) || 0
  },
  mod_fiscal: {
    title: 'Módulos Fiscais (MF)',
    bins: [
      { max: 1, color: '#38bdf8', label: 'Minifúndio (< 1 MF)' },
      { max: 4, color: '#10b981', label: 'Pequena Propriedade (1-4 MF)' },
      { max: 15, color: '#f59e0b', label: 'Média Propriedade (4-15 MF)' },
      { max: Infinity, color: '#ef4444', label: 'Grande Propriedade (> 15 MF)' }
    ],
    getValue: (p) => Number(p.mod_fiscal) || 0
  },
  num_area: {
    title: 'Área Total do Imóvel (ha)',
    bins: [
      { max: 10, color: '#dcfce7', label: 'Até 10 ha' },
      { max: 50, color: '#86efac', label: '10 a 50 ha' },
      { max: 200, color: '#22c55e', label: '50 a 200 ha' },
      { max: Infinity, color: '#14532d', label: 'Acima de 200 ha' }
    ],
    getValue: (p) => Number(p.num_area) || 0
  },
  padrao: {
    title: 'Estilo Institucional / QGIS',
    bins: [
      { max: Infinity, color: '#8b5cf6', label: 'Imóvel Rural com Passivo' }
    ],
    getValue: () => 1
  }
};

function getFeatureColor(feature) {
  const cfg = THEMATIC_CONFIGS[state.thematicMode] || THEMATIC_CONFIGS.pas_rl;
  const val = cfg.getValue(feature.properties);
  for (const bin of cfg.bins) {
    if (val <= bin.max) {
      return bin.color;
    }
  }
  return '#94a3b8';
}

/**
 * Render CAR Layer with current styles and popups
 */
function renderCarLayer() {
  if (state.layers.car) {
    state.map.removeLayer(state.layers.car);
  }

  const geoDataToRender = {
    type: 'FeatureCollection',
    features: state.data.filteredCarFeatures
  };

  state.layers.car = L.geoJSON(geoDataToRender, {
    style: (feature) => {
      const color = getFeatureColor(feature);
      return {
        fillColor: color,
        fillOpacity: state.carOpacity,
        weight: 1.2,
        color: '#1e293b',
        opacity: 0.8
      };
    },
    onEachFeature: (feature, layer) => {
      const p = feature.properties;
      const mod = Number(p.mod_fiscal) || 0;
      let badgeClass = 'badge-minifundio';
      let badgeLabel = 'Minifúndio';
      if (mod >= 1 && mod <= 4) { badgeClass = 'badge-pequena'; badgeLabel = 'Pequena Propriedade'; }
      else if (mod > 4 && mod <= 15) { badgeClass = 'badge-media'; badgeLabel = 'Média Propriedade'; }
      else if (mod > 15) { badgeClass = 'badge-grande'; badgeLabel = 'Grande Propriedade'; }

      const areaVal = Number(p.num_area || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const rlVal = Number(p.pas_rl || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const appVal = Number(p.pas_app || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const aurVal = Number(p.pas_aur || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const mfVal = Number(p.mod_fiscal || 0).toFixed(2);

      // Tooltip for quick hover
      layer.bindTooltip(`
        <strong>${p.cod_imovel.substring(0, 20)}...</strong><br>
        Passivo RL: <strong>${rlVal} ha</strong> | Área: ${areaVal} ha
      `, { sticky: true, opacity: 0.95 });

      // Click Popup Card
      const popupContent = `
        <div class="car-popup-card">
          <div class="popup-header">
            <span class="popup-badge ${badgeClass}">${badgeLabel} (${mfVal} MF)</span>
            <div class="popup-code">
              <span title="${p.cod_imovel}">${p.cod_imovel}</span>
              <button class="btn-copy-code" onclick="copyToClipboard('${p.cod_imovel}')" title="Copiar Código CAR">
                <i class="fa-regular fa-copy"></i>
              </button>
            </div>
          </div>

          <div class="popup-stats-grid">
            <div class="popup-stat-item">
              <div class="popup-stat-label">Área do Imóvel</div>
              <div class="popup-stat-val">${areaVal} <span style="font-size:10px;font-weight:400;">ha</span></div>
            </div>
            <div class="popup-stat-item">
              <div class="popup-stat-label">Módulos Fiscais</div>
              <div class="popup-stat-val">${mfVal} <span style="font-size:10px;font-weight:400;">MF</span></div>
            </div>
            <div class="popup-stat-item" style="border-left: 2px solid #ef4444;">
              <div class="popup-stat-label">Passivo Res. Legal</div>
              <div class="popup-stat-val alert-val">${rlVal} <span style="font-size:10px;font-weight:400;">ha</span></div>
            </div>
            <div class="popup-stat-item" style="border-left: 2px solid #0284c7;">
              <div class="popup-stat-label">Passivo APP</div>
              <div class="popup-stat-val" style="color: #0284c7;">${appVal} <span style="font-size:10px;font-weight:400;">ha</span></div>
            </div>
          </div>

          <div style="font-size: 11px; color: #64748b; margin-bottom: 6px;">
            <strong>Passivo AUR:</strong> ${aurVal} ha &bull; <strong>Município:</strong> Mariana - MG
          </div>

          <button class="btn-table-zoom" style="width: 100%; padding: 6px; font-size: 11px;" onclick="zoomToFeature('${p.cod_imovel}')">
            <i class="fa-solid fa-magnifying-glass-plus"></i> Centralizar neste Imóvel
          </button>
        </div>
      `;

      layer.bindPopup(popupContent, { maxWidth: 320 });

      // Hover visual feedback
      layer.on('mouseover', () => {
        layer.setStyle({ weight: 2.5, color: '#ffffff', opacity: 1 });
        layer.bringToFront();
      });

      layer.on('mouseout', () => {
        state.layers.car.resetStyle(layer);
      });
    }
  }).addTo(state.map);
}

/**
 * Update Dynamic Legend based on active mode
 */
function updateLegend() {
  const cfg = THEMATIC_CONFIGS[state.thematicMode] || THEMATIC_CONFIGS.pas_rl;
  document.getElementById('legend-title').textContent = cfg.title;

  // Calculate counts for each bin
  const counts = new Array(cfg.bins.length).fill(0);
  state.data.filteredCarFeatures.forEach(f => {
    const val = cfg.getValue(f.properties);
    for (let i = 0; i < cfg.bins.length; i++) {
      if (val <= cfg.bins[i].max) {
        counts[i]++;
        break;
      }
    }
  });

  const listEl = document.getElementById('legend-items');
  listEl.innerHTML = '';

  cfg.bins.forEach((bin, idx) => {
    const row = document.createElement('div');
    row.className = 'legend-row';
    row.innerHTML = `
      <div style="display:flex; align-items:center;">
        <span class="legend-color-box" style="background-color: ${bin.color};"></span>
        <span class="legend-label">${bin.label}</span>
      </div>
      <span class="legend-count">${counts[idx]}</span>
    `;
    listEl.appendChild(row);
  });
}

/**
 * Filter CAR Data
 */
function applyFilters() {
  const mfFilter = document.getElementById('filter-mod-fiscal').value;
  const minRlFilter = parseFloat(document.getElementById('filter-min-rl').value) || 0;

  state.data.filteredCarFeatures = state.data.car.features.filter(f => {
    const p = f.properties;
    const mf = Number(p.mod_fiscal) || 0;
    const rl = Number(p.pas_rl) || 0;

    // Filter MF
    if (mfFilter === 'minifundio' && mf >= 1) return false;
    if (mfFilter === 'pequena' && (mf < 1 || mf > 4)) return false;
    if (mfFilter === 'media' && (mf <= 4 || mf > 15)) return false;
    if (mfFilter === 'grande' && mf <= 15) return false;

    // Filter Min RL
    if (rl < minRlFilter) return false;

    return true;
  });

  // Re-render layer, table, legend and charts
  renderCarLayer();
  renderDataTable();
  updateLegend();
  updateStatsSummary();
  updateCharts();

  // Update visible count in filter bar
  const total = state.data.car.features.length;
  const filtered = state.data.filteredCarFeatures.length;
  document.getElementById('filtered-count-badge').textContent = `Exibindo ${filtered} de ${total} imóveis`;
}

function resetFilters() {
  document.getElementById('filter-mod-fiscal').value = 'all';
  document.getElementById('filter-min-rl').value = '0';
  document.getElementById('filter-rl-label').textContent = '0 ha';
  applyFilters();
}

/**
 * Render Data Table Explorer
 */
function renderDataTable() {
  const tbody = document.getElementById('data-table-body');
  const searchVal = (document.getElementById('table-search-input')?.value || '').toLowerCase().trim();

  let rows = [...state.data.filteredCarFeatures];

  // Table internal text search
  if (searchVal) {
    rows = rows.filter(f => {
      const p = f.properties;
      return (p.cod_imovel || '').toLowerCase().includes(searchVal);
    });
  }

  // Sorting
  const col = state.tableSort.column;
  const asc = state.tableSort.asc;
  rows.sort((a, b) => {
    let valA = a.properties[col];
    let valB = b.properties[col];
    if (typeof valA === 'string') {
      return asc ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    valA = Number(valA) || 0;
    valB = Number(valB) || 0;
    return asc ? valA - valB : valB - valA;
  });

  document.getElementById('table-records-count').textContent = `${rows.length} imóveis`;

  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding: 20px; color: #94a3b8;">Nenhum imóvel encontrado com os filtros atuais.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map((f, index) => {
    const p = f.properties;
    const rl = Number(p.pas_rl || 0);
    const rlColor = rl > 15 ? '#b91c1c' : (rl > 5 ? '#ef4444' : '#d97706');

    return `
      <tr id="row-${p.cod_imovel}">
        <td style="color: #64748b; font-weight: 500;">${index + 1}</td>
        <td style="font-family: monospace; font-weight: 600; color: #0284c7;" title="${p.cod_imovel}">${p.cod_imovel.substring(0, 22)}...</td>
        <td>${Number(p.mod_fiscal || 0).toFixed(2)} MF</td>
        <td>${Number(p.num_area || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ha</td>
        <td style="font-weight: 700; color: ${rlColor};">${rl.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ha</td>
        <td>${Number(p.pas_app || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ha</td>
        <td>${Number(p.pas_aur || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ha</td>
        <td>
          <button class="btn-table-zoom" onclick="zoomToFeature('${p.cod_imovel}')" title="Ver no Mapa">
            <i class="fa-solid fa-location-crosshairs"></i> Ver
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

/**
 * Sort Table Column
 */
function sortTable(column) {
  if (state.tableSort.column === column) {
    state.tableSort.asc = !state.tableSort.asc;
  } else {
    state.tableSort.column = column;
    state.tableSort.asc = false;
  }
  renderDataTable();
}

/**
 * Zoom and highlight a specific CAR feature
 */
function zoomToFeature(codImovel) {
  let targetLayer = null;

  state.layers.car.eachLayer((layer) => {
    if (layer.feature && layer.feature.properties.cod_imovel === codImovel) {
      targetLayer = layer;
    }
  });

  if (targetLayer) {
    const bounds = targetLayer.getBounds();
    state.map.fitBounds(bounds, { padding: [80, 80], maxZoom: 16 });

    // Flash highlight
    state.layers.highlight.clearLayers();
    const highlightPoly = L.geoJSON(targetLayer.feature, {
      style: {
        color: '#fbbf24',
        weight: 4,
        fillColor: '#fbbf24',
        fillOpacity: 0.35
      }
    }).addTo(state.layers.highlight);

    setTimeout(() => {
      targetLayer.openPopup();
    }, 400);

    setTimeout(() => {
      state.layers.highlight.clearLayers();
    }, 5000);
  }
}

/**
 * Autocomplete Search Setup
 */
function setupSearchAutocomplete() {
  const searchInput = document.getElementById('search-car-input');
  const dropdown = document.getElementById('search-dropdown');
  const clearBtn = document.getElementById('clear-search-btn');

  searchInput.addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    if (!q) {
      dropdown.style.display = 'none';
      clearBtn.style.display = 'none';
      return;
    }

    clearBtn.style.display = 'block';

    const matches = state.data.car.features.filter(f =>
      (f.properties.cod_imovel || '').toLowerCase().includes(q)
    ).slice(0, 8);

    if (matches.length === 0) {
      dropdown.innerHTML = `<div style="padding: 10px; font-size: 12px; color: #94a3b8; text-align: center;">Nenhum imóvel com este código.</div>`;
    } else {
      dropdown.innerHTML = matches.map(f => {
        const p = f.properties;
        return `
          <div class="search-result-item" onclick="selectSearchResult('${p.cod_imovel}')">
            <div class="search-result-title"><i class="fa-solid fa-map-pin"></i> ${p.cod_imovel}</div>
            <div class="search-result-meta">
              <span>Área: ${Number(p.num_area).toFixed(1)} ha</span>
              <span style="color:#ef4444; font-weight:600;">Passivo RL: ${Number(p.pas_rl).toFixed(2)} ha</span>
              <span>${Number(p.mod_fiscal).toFixed(2)} MF</span>
            </div>
          </div>
        `;
      }).join('');
    }

    dropdown.style.display = 'block';
  });

  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    dropdown.style.display = 'none';
    clearBtn.style.display = 'none';
  });

  // Close dropdown on outside click
  document.addEventListener('click', (e) => {
    if (!searchInput.contains(e.target) && !dropdown.contains(e.target)) {
      dropdown.style.display = 'none';
    }
  });
}

function selectSearchResult(codImovel) {
  document.getElementById('search-dropdown').style.display = 'none';
  document.getElementById('search-car-input').value = codImovel;
  zoomToFeature(codImovel);
}

/**
 * Statistics Dashboard Calculations & Charts
 */
function updateStatsSummary() {
  const features = state.data.filteredCarFeatures;
  let totalArea = 0;
  let totalRL = 0;
  let totalAPP = 0;
  let totalAUR = 0;

  features.forEach(f => {
    const p = f.properties;
    totalArea += Number(p.num_area) || 0;
    totalRL += Number(p.pas_rl) || 0;
    totalAPP += Number(p.pas_app) || 0;
    totalAUR += Number(p.pas_aur) || 0;
  });

  const count = features.length;
  const avgRL = count > 0 ? (totalRL / count).toFixed(2) : '0';

  // Update UI Elements
  document.getElementById('kpi-total-imoveis').textContent = count.toLocaleString('pt-BR');
  document.getElementById('kpi-total-area').textContent = totalArea.toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' ha';
  document.getElementById('kpi-total-rl').textContent = totalRL.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' ha';
  document.getElementById('kpi-total-app').textContent = totalAPP.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' ha';
  document.getElementById('kpi-avg-rl').textContent = avgRL.replace('.', ',') + ' ha/imóvel';
}

function initCharts() {
  if (typeof Chart === 'undefined') return;

  // Chart 1: Fiscal Module Distribution
  const ctxMod = document.getElementById('chart-mod-fiscal')?.getContext('2d');
  if (ctxMod) {
    state.charts.modFiscal = new Chart(ctxMod, {
      type: 'doughnut',
      data: {
        labels: ['Minifúndio (<1 MF)', 'Pequena (1-4 MF)', 'Média (4-15 MF)', 'Grande (>15 MF)'],
        datasets: [{
          data: [202, 160, 60, 36],
          backgroundColor: ['#38bdf8', '#10b981', '#f59e0b', '#ef4444'],
          borderWidth: 1,
          borderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { font: { size: 10, family: 'Inter' }, boxWidth: 12 }
          }
        }
      }
    });
  }

  // Chart 2: Top 5 Deficits Bar Chart
  const ctxTop = document.getElementById('chart-top-deficits')?.getContext('2d');
  if (ctxTop) {
    state.charts.topDeficits = new Chart(ctxTop, {
      type: 'bar',
      data: {
        labels: [],
        datasets: [{
          label: 'Passivo RL (ha)',
          data: [],
          backgroundColor: '#ef4444',
          borderRadius: 4
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: { title: { display: true, text: 'Hectares (ha)', font: { size: 10 } } },
          y: { ticks: { font: { size: 9 } } }
        }
      }
    });
  }

  updateCharts();
}

function updateCharts() {
  if (!state.data.car) return;

  const features = state.data.filteredCarFeatures;

  // 1. Mod Fiscal Distribution
  const modCounts = [0, 0, 0, 0];
  features.forEach(f => {
    const mf = Number(f.properties.mod_fiscal) || 0;
    if (mf < 1) modCounts[0]++;
    else if (mf <= 4) modCounts[1]++;
    else if (mf <= 15) modCounts[2]++;
    else modCounts[3]++;
  });

  if (state.charts.modFiscal) {
    state.charts.modFiscal.data.datasets[0].data = modCounts;
    state.charts.modFiscal.update();
  }

  // 2. Top 5 Deficits
  const sorted = [...features].sort((a, b) => (Number(b.properties.pas_rl) || 0) - (Number(a.properties.pas_rl) || 0)).slice(0, 5);
  const labels = sorted.map(f => f.properties.cod_imovel.substring(0, 14) + '...');
  const data = sorted.map(f => Number(f.properties.pas_rl || 0).toFixed(1));

  if (state.charts.topDeficits) {
    state.charts.topDeficits.data.labels = labels;
    state.charts.topDeficits.data.datasets[0].data = data;
    state.charts.topDeficits.update();
  }
}

/**
 * Spatial Measurement Tool (Distance & Area)
 */
function activateMeasure(mode) {
  if (state.measureMode === mode) {
    deactivateMeasure();
    return;
  }

  deactivateMeasure();
  state.measureMode = mode;
  state.measurePoints = [];
  document.getElementById('measure-toolbar').style.display = 'flex';
  document.getElementById(`btn-measure-${mode}`).classList.add('active');
  document.getElementById('map').style.cursor = 'crosshair';

  state.map.on('click', handleMeasureClick);
}

function deactivateMeasure() {
  state.measureMode = null;
  state.measurePoints = [];
  state.measureLayer.clearLayers();
  document.getElementById('measure-toolbar').style.display = 'none';
  document.querySelectorAll('.btn-measure').forEach(b => b.classList.remove('active'));
  document.getElementById('measure-result-val').textContent = 'Clique no mapa para iniciar';
  document.getElementById('map').style.cursor = '';
  state.map.off('click', handleMeasureClick);
}

function handleMeasureClick(e) {
  const latlng = e.latlng;
  state.measurePoints.push(latlng);

  // Add marker at point
  L.circleMarker(latlng, { radius: 5, color: '#0f766e', fillColor: '#ffffff', fillOpacity: 1 }).addTo(state.measureLayer);

  if (state.measureMode === 'distance') {
    if (state.measurePoints.length > 1) {
      // Draw line
      L.polyline(state.measurePoints, { color: '#0f766e', weight: 3, dashArray: '5, 5' }).addTo(state.measureLayer);

      // Compute total distance (Haversine)
      let totalDistM = 0;
      for (let i = 0; i < state.measurePoints.length - 1; i++) {
        totalDistM += state.measurePoints[i].distanceTo(state.measurePoints[i + 1]);
      }

      const formatted = totalDistM > 1000 ? `${(totalDistM / 1000).toFixed(2)} km` : `${Math.round(totalDistM)} m`;
      document.getElementById('measure-result-val').textContent = `Distância: ${formatted}`;
    } else {
      document.getElementById('measure-result-val').textContent = 'Clique no próximo ponto...';
    }
  } else if (state.measureMode === 'area') {
    if (state.measurePoints.length >= 3) {
      // Draw polygon
      L.polygon(state.measurePoints, { color: '#0f766e', fillColor: '#0f766e', fillOpacity: 0.25 }).addTo(state.measureLayer);

      // Compute approximate spherical polygon area
      const areaM2 = computePolygonArea(state.measurePoints);
      const areaHa = (areaM2 / 10000).toFixed(2);
      document.getElementById('measure-result-val').textContent = `Área: ${areaHa} ha (${Math.round(areaM2).toLocaleString('pt-BR')} m²)`;
    } else {
      document.getElementById('measure-result-val').textContent = `Pontos: ${state.measurePoints.length} (mínimo 3 para área)`;
    }
  }
}

// Spherical polygon area approximation
function computePolygonArea(coords) {
  const radius = 6378137; // Earth radius in meters
  let area = 0;
  if (coords.length < 3) return 0;
  for (let i = 0; i < coords.length; i++) {
    const p1 = coords[i];
    const p2 = coords[(i + 1) % coords.length];
    area += ((p2.lng - p1.lng) * (Math.PI / 180)) * (2 + Math.sin(p1.lat * (Math.PI / 180)) + Math.sin(p2.lat * (Math.PI / 180)));
  }
  return Math.abs((area * radius * radius) / 2.0);
}

/**
 * Export Tools: CSV and GeoJSON
 */
function exportCSV() {
  const features = state.data.filteredCarFeatures;
  if (features.length === 0) {
    alert('Nenhum registro para exportar.');
    return;
  }

  const headers = ['cod_imovel', 'municipio', 'mod_fiscal', 'num_area_ha', 'pas_rl_ha', 'pas_app_ha', 'pas_aur_ha'];
  let csvContent = '\uFEFF' + headers.join(';') + '\n';

  features.forEach(f => {
    const p = f.properties;
    const row = [
      `"${p.cod_imovel || ''}"`,
      `"${p.municipio || 'Mariana'}"`,
      p.mod_fiscal,
      p.num_area,
      p.pas_rl,
      p.pas_app,
      p.pas_aur
    ];
    csvContent += row.join(';') + '\n';
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `car_mariana_export_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportGeoJSON() {
  const geojson = {
    type: 'FeatureCollection',
    name: 'car_passivo_rl_mariana_filtrado',
    crs: { type: 'name', properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' } },
    features: state.data.filteredCarFeatures
  };

  const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: 'application/geo+json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `car_mariana_${new Date().toISOString().slice(0,10)}.geojson`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Capture Map Image / Snapshot
 */
function captureMapImage() {
  if (typeof html2canvas === 'undefined') {
    alert('Biblioteca de captura não disponível.');
    return;
  }

  const mapEl = document.getElementById('map');
  const btn = document.getElementById('btn-export-map');
  const originalHtml = btn.innerHTML;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Gerando...';

  html2canvas(mapEl, { useCORS: true, allowTaint: true }).then(canvas => {
    // Add title banner to exported image
    const finalCanvas = document.createElement('canvas');
    finalCanvas.width = canvas.width;
    finalCanvas.height = canvas.height + 60;
    const ctx = finalCanvas.getContext('2d');

    // Header banner
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, finalCanvas.width, 60);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.fillText('Geo Portal Rio Doce Mais Vida - WebGIS Ambiental & Territorial', 20, 36);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px Inter, sans-serif';
    ctx.fillText(`Exportado em ${new Date().toLocaleDateString('pt-BR')} | Base de Dados: CAR Mariana & Limite Municipal`, 20, 52);

    // Draw map image
    ctx.drawImage(canvas, 0, 60);

    // Download
    const a = document.createElement('a');
    a.href = finalCanvas.toDataURL('image/png');
    a.download = `mapa_mariana_${new Date().toISOString().slice(0,10)}.png`;
    a.click();

    btn.innerHTML = originalHtml;
  }).catch(err => {
    console.error('Erro na exportação da imagem:', err);
    btn.innerHTML = originalHtml;
    alert('Não foi possível gerar a imagem devido a restrições de tiles externos.');
  });
}

/**
 * Utility: Copy to Clipboard
 */
function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    alert(`Código CAR copiado com sucesso:\n${text}`);
  }).catch(() => {
    prompt('Copie o código CAR abaixo:', text);
  });
}

/**
 * UI Event Listeners Setup
 */
function setupUIEventListeners() {
  // Sidebar Toggle
  const sidebar = document.getElementById('sidebar');
  const sidebarToggleBtn = document.getElementById('sidebar-toggle-btn');
  const btnToggleSidebarHeader = document.getElementById('btn-toggle-sidebar');

  const toggleSidebar = () => {
    sidebar.classList.toggle('collapsed');
  };

  sidebarToggleBtn.addEventListener('click', toggleSidebar);
  btnToggleSidebarHeader.addEventListener('click', toggleSidebar);

  // Sidebar Tab Navigation
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.sidebar-tab-content').forEach(c => c.classList.remove('active'));

      btn.classList.add('active');
      const tabId = btn.getAttribute('data-tab');
      document.getElementById(`tab-${tabId}`).classList.add('active');
    });
  });

  // Basemap Selector Cards
  document.querySelectorAll('.basemap-item').forEach(item => {
    item.addEventListener('click', () => {
      const basemapKey = item.getAttribute('data-basemap');
      if (basemapKey === state.activeBasemap) return;

      // Switch active layer
      state.map.removeLayer(state.basemaps[state.activeBasemap]);
      state.basemaps[basemapKey].addTo(state.map);
      state.activeBasemap = basemapKey;

      // Re-add vector layers on top
      if (state.layers.municipio) state.layers.municipio.bringToFront();
      if (state.layers.car) state.layers.car.bringToFront();

      document.querySelectorAll('.basemap-item').forEach(b => b.classList.remove('active'));
      item.classList.add('active');
    });
  });

  // Layer Visibility Switches
  document.getElementById('switch-layer-municipio').addEventListener('change', (e) => {
    if (e.target.checked) {
      state.map.addLayer(state.layers.municipio);
    } else {
      state.map.removeLayer(state.layers.municipio);
    }
  });

  document.getElementById('switch-layer-car').addEventListener('change', (e) => {
    if (e.target.checked) {
      state.map.addLayer(state.layers.car);
    } else {
      state.map.removeLayer(state.layers.car);
    }
  });

  // Opacity Sliders
  document.getElementById('slider-opacity-car').addEventListener('input', (e) => {
    state.carOpacity = parseFloat(e.target.value);
    document.getElementById('label-opacity-car').textContent = `${Math.round(state.carOpacity * 100)}%`;
    if (state.layers.car) {
      state.layers.car.setStyle({ fillOpacity: state.carOpacity });
    }
  });

  document.getElementById('slider-opacity-municipio').addEventListener('input', (e) => {
    state.municipioOpacity = parseFloat(e.target.value);
    document.getElementById('label-opacity-municipio').textContent = `${Math.round(state.municipioOpacity * 100)}%`;
    if (state.layers.municipio) {
      state.layers.municipio.setStyle({ fillOpacity: state.municipioOpacity });
    }
  });

  // Thematic Style Dropdown
  document.getElementById('thematic-style-select').addEventListener('change', (e) => {
    state.thematicMode = e.target.value;
    renderCarLayer();
    updateLegend();
  });

  // Zoom to Layers
  document.getElementById('btn-zoom-municipio').addEventListener('click', () => {
    if (state.layers.municipio) {
      state.map.fitBounds(state.layers.municipio.getBounds(), { padding: [25, 25] });
    }
  });

  document.getElementById('btn-zoom-car').addEventListener('click', () => {
    if (state.layers.car) {
      state.map.fitBounds(state.layers.car.getBounds(), { padding: [25, 25] });
    }
  });

  // Filters
  document.getElementById('filter-mod-fiscal').addEventListener('change', applyFilters);
  document.getElementById('filter-min-rl').addEventListener('input', (e) => {
    document.getElementById('filter-rl-label').textContent = `${e.target.value} ha`;
    applyFilters();
  });
  document.getElementById('btn-reset-filters').addEventListener('click', resetFilters);

  // Table Drawer Toggle
  const tableDrawer = document.getElementById('table-drawer');
  const btnToggleTable = document.getElementById('btn-toggle-table');
  const btnCloseTable = document.getElementById('btn-close-table');

  const toggleTable = () => {
    tableDrawer.classList.toggle('open');
    btnToggleTable.classList.toggle('active');
  };

  btnToggleTable.addEventListener('click', toggleTable);
  btnCloseTable.addEventListener('click', toggleTable);

  // Table Search
  document.getElementById('table-search-input').addEventListener('input', renderDataTable);

  // Measure Buttons
  document.getElementById('btn-tool-ruler').addEventListener('click', () => activateMeasure('distance'));
  document.getElementById('btn-tool-area').addEventListener('click', () => activateMeasure('area'));
  document.getElementById('btn-measure-distance').addEventListener('click', () => activateMeasure('distance'));
  document.getElementById('btn-measure-area').addEventListener('click', () => activateMeasure('area'));
  document.getElementById('btn-measure-clear').addEventListener('click', deactivateMeasure);

  // Fullscreen
  document.getElementById('btn-tool-fullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  });

  // Locate User (GPS)
  document.getElementById('btn-tool-locate').addEventListener('click', () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const coords = [pos.coords.latitude, pos.coords.longitude];
        state.map.setView(coords, 14);
        L.marker(coords).addTo(state.map).bindPopup('Sua localização aproximada').openPopup();
      }, () => {
        alert('Não foi possível obter sua localização geográfica.');
      });
    } else {
      alert('Geolocalização não suportada no seu navegador.');
    }
  });

  // Home Extent
  document.getElementById('btn-home-extent').addEventListener('click', () => {
    if (state.layers.municipio) {
      state.map.fitBounds(state.layers.municipio.getBounds(), { padding: [20, 20] });
    }
  });

  // Export Map
  document.getElementById('btn-export-map').addEventListener('click', captureMapImage);

  // Modals (About / Info)
  const modalAbout = document.getElementById('modal-about');
  document.getElementById('btn-about-modal').addEventListener('click', () => {
    modalAbout.classList.add('open');
  });
  document.getElementById('btn-close-about').addEventListener('click', () => {
    modalAbout.classList.remove('open');
  });
  modalAbout.addEventListener('click', (e) => {
    if (e.target === modalAbout) modalAbout.classList.remove('open');
  });

  // Legend Collapse Toggle
  document.getElementById('btn-toggle-legend').addEventListener('click', () => {
    const list = document.getElementById('legend-items');
    const icon = document.getElementById('icon-legend-toggle');
    if (list.style.display === 'none') {
      list.style.display = 'flex';
      icon.className = 'fa-solid fa-chevron-up';
    } else {
      list.style.display = 'none';
      icon.className = 'fa-solid fa-chevron-down';
    }
  });
}
