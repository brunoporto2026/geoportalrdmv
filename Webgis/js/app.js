/**
 * Geo Portal Rio Doce Mais Vida - WebGIS Territorial e Ambiental
 * Core Interactive Application Logic (Rio Doce Basin, Multicritério & Municipalities)
 */

// Application State
const state = {
  map: null,
  activeBasemap: 'osm',
  basemaps: {},
  layers: {
    limitePolo: null,
    municipiosPolo: null,
    multicriterio: null,
    manchaRejeito: null,
    measure: null,
    highlight: null
  },
  data: {
    limitePolo: null,
    municipiosPolo: null,
    multicriterio: null,
    manchaRejeito: null,
    filteredMunicipiosPolo: [],
    filteredMulticriterio: []
  },
  multicriterioFilter: 'all',
  activeTableTab: 'multicriterio', // 'multicriterio' | 'municipios'
  opacities: {
    limitePolo: 0.9,
    municipiosPolo: 0.35,
    multicriterio: 0.7,
    manchaRejeito: 0.75
  },
  measureMode: null, // 'distance' | 'area' | null
  measurePoints: [],
  measureLayer: null,
  charts: {
    multicriterio: null,
    topMunicipios: null
  },
  tableSort: {
    column: 'Classe',
    asc: true
  },
  currentTableRows: []
};

// Multicriterio Colors Config
const MULTICRITERIO_CLASSES = ['Muito alto', 'Alta', 'Médio', 'Baixo', 'Muito baixo'];
const MULTICRITERIO_COLORS = {
  'Muito alto': '#dc2626',
  'Alta': '#ea580c',
  'Médio': '#eab308',
  'Baixo': '#16a34a',
  'Muito baixo': '#0284c7'
};

function getMulticriterioColor(classe) {
  return MULTICRITERIO_COLORS[classe] || '#94a3b8';
}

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
  state.map = L.map('map', {
    center: [-19.5, -42.5],
    zoom: 8,
    zoomControl: false,
    preferCanvas: true,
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

  // Groups for measurements and highlight
  state.measureLayer = L.featureGroup().addTo(state.map);
  state.layers.highlight = L.featureGroup().addTo(state.map);

  // Mousemove coordinates display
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
 * Load all active GeoJSON layers (from embedded window globals or fetch fallback)
 */
async function loadGeoData() {
  try {
    // 1. Limite Geral do Polo Total / Bacia
    if (window.GEO_DATA_LIMITE_POLO) {
      state.data.limitePolo = window.GEO_DATA_LIMITE_POLO;
    } else {
      try {
        const res = await fetch('limite_polo_total.geojson');
        if (res.ok) state.data.limitePolo = await res.json();
      } catch (e) {}
    }

    // 2. 123 Municípios do Polo Total
    if (window.GEO_DATA_MUNICIPIOS_POLO) {
      state.data.municipiosPolo = window.GEO_DATA_MUNICIPIOS_POLO;
    } else {
      try {
        const res = await fetch('municipios_polo_total.geojson');
        if (res.ok) state.data.municipiosPolo = await res.json();
      } catch (e) {}
    }
    if (state.data.municipiosPolo) {
      state.data.filteredMunicipiosPolo = [...state.data.municipiosPolo.features];
    }

    // 3. Análise Multicritério
    if (window.GEO_DATA_MULTICRITERIO) {
      state.data.multicriterio = window.GEO_DATA_MULTICRITERIO;
    } else {
      try {
        const res = await fetch('multicriterio.geojson');
        if (res.ok) state.data.multicriterio = await res.json();
      } catch (e) {}
    }
    if (state.data.multicriterio) {
      state.data.filteredMulticriterio = [...state.data.multicriterio.features];
    }

    // 4. Mancha de Rejeito
    if (window.GEO_DATA_MANCHA_REJEITO) {
      state.data.manchaRejeito = window.GEO_DATA_MANCHA_REJEITO;
    } else {
      try {
        const res = await fetch('mancha_rejeito.geojson');
        if (res.ok) state.data.manchaRejeito = await res.json();
      } catch (e) {}
    }

    // Render layers on map (from background to foreground)
    renderLimitePoloLayer();
    renderMunicipiosPoloLayer();
    renderMulticriterioLayer();
    renderManchaRejeitoLayer();

    // Fit map bounds to Rio Doce Basin initially
    if (state.layers.limitePolo) {
      state.map.fitBounds(state.layers.limitePolo.getBounds(), { padding: [25, 25] });
    } else if (state.layers.municipiosPolo) {
      state.map.fitBounds(state.layers.municipiosPolo.getBounds(), { padding: [25, 25] });
    }

    // Update UI components
    updateStatsSummary();
    renderDataTable();
    updateLegend();
    setupSearchAutocomplete();

  } catch (err) {
    console.error('Erro ao carregar dados geográficos:', err);
  }
}

/**
 * Render Limite Geral do Polo Total (Bacia do Rio Doce)
 */
function renderLimitePoloLayer() {
  if (!state.data.limitePolo) return;
  if (state.layers.limitePolo) state.map.removeLayer(state.layers.limitePolo);

  state.layers.limitePolo = L.geoJSON(state.data.limitePolo, {
    style: {
      color: '#f59e0b',
      weight: 3.5,
      dashArray: '6, 6',
      fillColor: 'transparent',
      opacity: state.opacities.limitePolo
    },
    onEachFeature: (feature, layer) => {
      layer.bindTooltip('<strong>Perímetro Geral da Bacia / Polo Total</strong><br>Área: 54.685 km² (123 Municípios)', { sticky: true });
      layer.bindPopup(`
        <div style="padding: 10px;">
          <h4 style="font-weight: 700; color: #f59e0b; font-size: 14px; margin-bottom: 5px;">
            <i class="fa-solid fa-water"></i> Perímetro Geral da Bacia do Rio Doce
          </h4>
          <p style="font-size: 12px; color: #475569; margin: 3px 0;"><strong>Área Consolidada:</strong> 54.684,92 km²</p>
          <p style="font-size: 12px; color: #475569; margin: 3px 0;"><strong>Municípios Integrantes:</strong> 123 municípios</p>
          <p style="font-size: 12px; color: #475569; margin: 3px 0;"><strong>Polo:</strong> Rio Doce Mais Vida</p>
        </div>
      `);
    }
  });

  const checkbox = document.getElementById('switch-layer-limite-polo');
  if (!checkbox || checkbox.checked) {
    state.layers.limitePolo.addTo(state.map);
  }
}

/**
 * Render 123 Municípios do Polo Total
 */
function renderMunicipiosPoloLayer() {
  if (!state.data.municipiosPolo) return;
  if (state.layers.municipiosPolo) state.map.removeLayer(state.layers.municipiosPolo);

  state.layers.municipiosPolo = L.geoJSON(state.data.municipiosPolo, {
    style: {
      color: '#475569',
      weight: 1,
      dashArray: '2, 3',
      fillColor: '#0284c7',
      fillOpacity: state.opacities.municipiosPolo
    },
    onEachFeature: (feature, layer) => {
      const p = feature.properties || {};
      const areaFmt = Number(p.area || 0).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

      layer.bindTooltip(`<strong>${p.nome || 'Município'}</strong><br>Área: ${areaFmt} km²`, { sticky: true });

      layer.bindPopup(`
        <div style="padding: 10px;">
          <h4 style="font-weight: 700; color: #0284c7; margin-bottom: 5px; font-size: 14px;">
            <i class="fa-solid fa-city"></i> Município de ${p.nome || ''}
          </h4>
          <p style="font-size: 12px; color: #475569; margin: 2px 0;"><strong>Código IBGE:</strong> ${p.geocodigo || '-'}</p>
          <p style="font-size: 12px; color: #475569; margin: 2px 0;"><strong>Área Territorial:</strong> ${areaFmt} km²</p>
          <p style="font-size: 12px; color: #475569; margin: 2px 0;"><strong>Ano de Referência:</strong> ${p.anoderefer || '-'}</p>
          <p style="font-size: 12px; color: #475569; margin: 2px 0;"><strong>Gentílico:</strong> ${p.adpatrio || '-'}</p>
          <button class="btn-table-zoom" style="width: 100%; margin-top: 8px; padding: 5px;" onclick="zoomToMunicipio('${p.geocodigo}')">
            <i class="fa-solid fa-magnifying-glass-plus"></i> Centralizar neste Município
          </button>
        </div>
      `);

      layer.on('mouseover', () => {
        layer.setStyle({ weight: 2.5, color: '#0284c7', fillOpacity: 0.55 });
      });
      layer.on('mouseout', () => {
        state.layers.municipiosPolo.resetStyle(layer);
      });
    }
  });

  const checkbox = document.getElementById('switch-layer-municipios-polo');
  if (!checkbox || checkbox.checked) {
    state.layers.municipiosPolo.addTo(state.map);
  }
}

/**
 * Render Análise Multicritério Layer (filtered)
 */
function renderMulticriterioLayer() {
  if (!state.data.multicriterio) return;
  if (state.layers.multicriterio) state.map.removeLayer(state.layers.multicriterio);

  const geoData = {
    type: 'FeatureCollection',
    features: state.data.filteredMulticriterio
  };

  state.layers.multicriterio = L.geoJSON(geoData, {
    style: (feature) => {
      const c = feature.properties ? feature.properties.Classe : '';
      return {
        fillColor: getMulticriterioColor(c),
        fillOpacity: state.opacities.multicriterio,
        weight: 0.6,
        color: '#1e293b',
        opacity: 0.6
      };
    },
    onEachFeature: (feature, layer) => {
      const p = feature.properties || {};
      const c = p.Classe || 'Não classificado';
      let badgeStyle = 'background:#fee2e2; color:#b91c1c;';
      if (c === 'Alta') badgeStyle = 'background:#ffedd5; color:#c2410c;';
      else if (c === 'Médio') badgeStyle = 'background:#fef9c3; color:#a16207;';
      else if (c === 'Baixo') badgeStyle = 'background:#dcfce7; color:#15803d;';
      else if (c === 'Muito baixo') badgeStyle = 'background:#e0f2fe; color:#0369a1;';

      layer.bindTooltip(`Priorização Multicritério: <strong>${c}</strong>`, { sticky: true });

      layer.bindPopup(`
        <div style="padding: 10px;">
          <h4 style="font-weight: 700; color: #0f172a; margin-bottom: 6px; font-size: 13px;">
            <i class="fa-solid fa-chart-line" style="color:#dc2626;"></i> Análise Multicritério Ambiental
          </h4>
          <div style="margin-bottom: 8px;">
            <span style="display:inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: 700; ${badgeStyle}">
              Prioridade: ${c}
            </span>
          </div>
          <p style="font-size: 12px; color: #475569; line-height: 1.4;">
            Polígono identificado pelo modelo multicritério integrado da Bacia do Rio Doce para ações de restauração e conservação.
          </p>
        </div>
      `);

      layer.on('mouseover', () => {
        layer.setStyle({ weight: 2, color: '#ffffff', fillOpacity: 0.9 });
        layer.bringToFront();
      });
      layer.on('mouseout', () => {
        state.layers.multicriterio.resetStyle(layer);
      });
    }
  });

  const checkbox = document.getElementById('switch-layer-multicriterio');
  if (!checkbox || checkbox.checked) {
    state.layers.multicriterio.addTo(state.map);
  }
}

/**
 * Render Mancha de Rejeito Layer
 */
function renderManchaRejeitoLayer() {
  if (!state.data.manchaRejeito) return;
  if (state.layers.manchaRejeito) state.map.removeLayer(state.layers.manchaRejeito);

  state.layers.manchaRejeito = L.geoJSON(state.data.manchaRejeito, {
    style: {
      color: '#713f12',
      weight: 2,
      fillColor: '#854d0e',
      fillOpacity: state.opacities.manchaRejeito
    },
    onEachFeature: (feature, layer) => {
      layer.bindTooltip('<strong>Mancha de Rejeito</strong>', { sticky: true });
    }
  });

  const checkbox = document.getElementById('switch-layer-mancha');
  if (checkbox && checkbox.checked) {
    state.layers.manchaRejeito.addTo(state.map);
  }
}

/**
 * Dynamic Legend Generator
 */
function updateLegend() {
  const listEl = document.getElementById('legend-items');
  const titleEl = document.getElementById('legend-title');
  if (!listEl || !titleEl) return;
  listEl.innerHTML = '';

  const isMcActive = state.layers.multicriterio && state.map.hasLayer(state.layers.multicriterio);
  const isMunActive = state.layers.municipiosPolo && state.map.hasLayer(state.layers.municipiosPolo);
  const isLimActive = state.layers.limitePolo && state.map.hasLayer(state.layers.limitePolo);

  titleEl.textContent = isMcActive ? 'Prioridade Multicritério' : 'Legenda do Mapa';

  if (isMcActive) {
    const mcCounts = { 'Muito alto': 0, 'Alta': 0, 'Médio': 0, 'Baixo': 0, 'Muito baixo': 0 };
    state.data.filteredMulticriterio.forEach(f => {
      const c = f.properties && f.properties.Classe;
      if (mcCounts[c] !== undefined) mcCounts[c]++;
    });

    MULTICRITERIO_CLASSES.forEach(c => {
      if (mcCounts[c] === 0 && state.multicriterioFilter !== 'all') return;
      const row = document.createElement('div');
      row.className = 'legend-row';
      row.innerHTML = `
        <div style="display:flex; align-items:center;">
          <span class="legend-color-box" style="background-color: ${MULTICRITERIO_COLORS[c]};"></span>
          <span class="legend-label">${c}</span>
        </div>
        <span class="legend-count">${mcCounts[c]}</span>
      `;
      listEl.appendChild(row);
    });
  }

  if (isMunActive || isLimActive) {
    const sep = document.createElement('div');
    if (isMcActive) {
      sep.style.cssText = 'font-weight:700; font-size:11px; margin-top:8px; padding-top:6px; border-top:1px dashed #cbd5e1; color:#0f172a;';
      sep.textContent = 'Limites Territoriais:';
      listEl.appendChild(sep);
    }

    if (isMunActive) {
      const row = document.createElement('div');
      row.className = 'legend-row';
      row.innerHTML = `
        <div style="display:flex; align-items:center;">
          <span class="legend-color-box" style="background-color: rgba(2, 132, 199, 0.35); border: 1px dashed #475569;"></span>
          <span class="legend-label">Municípios Polo</span>
        </div>
        <span class="legend-count">${state.data.municipiosPolo ? state.data.municipiosPolo.features.length : 123}</span>
      `;
      listEl.appendChild(row);
    }

    if (isLimActive) {
      const row = document.createElement('div');
      row.className = 'legend-row';
      row.innerHTML = `
        <div style="display:flex; align-items:center;">
          <span class="legend-color-box" style="background-color: transparent; border: 2px dashed #f59e0b;"></span>
          <span class="legend-label">Perímetro Bacia / Polo</span>
        </div>
        <span class="legend-count">1</span>
      `;
      listEl.appendChild(row);
    }
  }

  if (!isMcActive && !isMunActive && !isLimActive) {
    listEl.innerHTML = '<div style="font-size: 0.725rem; color: #94a3b8; padding: 4px 0;">Nenhuma camada ativa no mapa.</div>';
  }
}

/**
 * Filter Multicritério Data
 */
function applyFilters() {
  if (!state.data.multicriterio) return;
  const classeFilter = document.getElementById('filter-multicriterio-classe')?.value || 'all';
  state.multicriterioFilter = classeFilter;

  if (classeFilter === 'all') {
    state.data.filteredMulticriterio = [...state.data.multicriterio.features];
  } else {
    state.data.filteredMulticriterio = state.data.multicriterio.features.filter(f =>
      (f.properties && f.properties.Classe) === classeFilter
    );
  }

  renderMulticriterioLayer();
  renderDataTable();
  updateLegend();
  updateStatsSummary();
  updateCharts();

  const total = state.data.multicriterio.features.length;
  const filtered = state.data.filteredMulticriterio.length;
  const badge = document.getElementById('filtered-count-badge');
  if (badge) badge.textContent = `Exibindo ${filtered} de ${total}`;
}

function resetFilters() {
  const select = document.getElementById('filter-multicriterio-classe');
  if (select) select.value = 'all';
  applyFilters();
}

/**
 * Switch and Render Data Table based on Active Table Tab
 */
function renderDataTable() {
  const thead = document.getElementById('data-table-head');
  const tbody = document.getElementById('data-table-body');
  const searchVal = (document.getElementById('table-search-input')?.value || '').toLowerCase().trim();
  const countBadge = document.getElementById('table-records-count');

  if (state.activeTableTab === 'municipios') {
    renderMunicipiosTable(thead, tbody, searchVal, countBadge);
  } else {
    renderMulticriterioTable(thead, tbody, searchVal, countBadge);
  }
}

function renderMunicipiosTable(thead, tbody, searchVal, countBadge) {
  thead.innerHTML = `
    <tr>
      <th style="width: 40px;">#</th>
      <th onclick="sortTable('nome')">Nome do Município <i class="fa-solid fa-sort"></i></th>
      <th onclick="sortTable('geocodigo')">Código IBGE <i class="fa-solid fa-sort"></i></th>
      <th onclick="sortTable('area')">Área Territorial (km²) <i class="fa-solid fa-sort"></i></th>
      <th onclick="sortTable('anoderefer')">Criação <i class="fa-solid fa-sort"></i></th>
      <th>Gentílico</th>
      <th style="width: 75px;">Ações</th>
    </tr>
  `;

  if (!state.data.municipiosPolo) return;
  let rows = [...state.data.municipiosPolo.features];

  if (searchVal) {
    rows = rows.filter(f =>
      (f.properties.nome || '').toLowerCase().includes(searchVal) ||
      (f.properties.geocodigo || '').includes(searchVal)
    );
  }

  const col = state.tableSort.column;
  const asc = state.tableSort.asc;
  if (col !== 'Classe') {
    rows.sort((a, b) => {
      let valA = a.properties[col];
      let valB = b.properties[col];
      if (typeof valA === 'string' && typeof valB === 'string') {
        return asc ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      valA = Number(valA) || 0;
      valB = Number(valB) || 0;
      return asc ? valA - valB : valB - valA;
    });
  }

  countBadge.textContent = `${rows.length} municípios`;

  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding: 20px; color: #94a3b8;">Nenhum município encontrado.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map((f, index) => {
    const p = f.properties;
    return `
      <tr>
        <td style="color: #64748b; font-weight: 500;">${index + 1}</td>
        <td style="font-weight: 700; color: #0f172a;">${p.nome || ''}</td>
        <td style="font-family: monospace; color: #0284c7;">${p.geocodigo || ''}</td>
        <td>${Number(p.area || 0).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km²</td>
        <td>${p.anoderefer || '-'}</td>
        <td style="color: #64748b;">${p.adpatrio || '-'}</td>
        <td>
          <button class="btn-table-zoom" onclick="zoomToMunicipio('${p.geocodigo}')" title="Ver no Mapa">
            <i class="fa-solid fa-location-crosshairs"></i> Ver
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function renderMulticriterioTable(thead, tbody, searchVal, countBadge) {
  thead.innerHTML = `
    <tr>
      <th style="width: 45px;">#</th>
      <th onclick="sortTable('Classe')">Classe de Prioridade <i class="fa-solid fa-sort"></i></th>
      <th>Descrição Ambiental</th>
      <th style="width: 75px;">Ações</th>
    </tr>
  `;

  if (!state.data.multicriterio) return;
  let rows = [...state.data.filteredMulticriterio];

  if (searchVal) {
    rows = rows.filter(f => (f.properties.Classe || '').toLowerCase().includes(searchVal));
  }

  if (state.tableSort.column === 'Classe') {
    const rank = { 'Muito alto': 1, 'Alta': 2, 'Médio': 3, 'Baixo': 4, 'Muito baixo': 5 };
    const asc = state.tableSort.asc;
    rows.sort((a, b) => {
      const rA = rank[a.properties?.Classe] || 99;
      const rB = rank[b.properties?.Classe] || 99;
      return asc ? rA - rB : rB - rA;
    });
  }

  state.currentTableRows = rows;
  countBadge.textContent = `${rows.length} áreas`;

  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding: 20px; color: #94a3b8;">Nenhuma área encontrada.</td></tr>`;
    return;
  }

  const displayLimit = 250;
  tbody.innerHTML = rows.slice(0, displayLimit).map((f, index) => {
    const p = f.properties || {};
    const c = p.Classe || 'N/A';
    const color = getMulticriterioColor(c);
    return `
      <tr>
        <td style="color: #64748b;">${index + 1}</td>
        <td>
          <span style="display:inline-flex; align-items:center; gap:6px; font-weight:700; color:${color};">
            <span style="width:10px; height:10px; border-radius:2px; background:${color};"></span>
            ${c}
          </span>
        </td>
        <td style="color: #475569;">Área prioritária da Bacia do Rio Doce</td>
        <td>
          <button class="btn-table-zoom" onclick="zoomToMulticriterio(${index})" title="Ver no Mapa">
            <i class="fa-solid fa-location-crosshairs"></i> Ver
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function sortTable(column) {
  if (state.tableSort.column === column) {
    state.tableSort.asc = !state.tableSort.asc;
  } else {
    state.tableSort.column = column;
    state.tableSort.asc = column === 'Classe' || column === 'nome';
  }
  renderDataTable();
}

/**
 * Zoom to specific features
 */
function zoomToMunicipio(geocodigo) {
  let targetLayer = null;
  if (state.layers.municipiosPolo) {
    state.layers.municipiosPolo.eachLayer((layer) => {
      if (layer.feature && layer.feature.properties.geocodigo === geocodigo) {
        targetLayer = layer;
      }
    });
  }

  if (targetLayer) {
    state.map.fitBounds(targetLayer.getBounds(), { padding: [50, 50] });

    state.layers.highlight.clearLayers();
    L.geoJSON(targetLayer.feature, {
      style: { color: '#0284c7', weight: 3.5, fillColor: '#38bdf8', fillOpacity: 0.3 }
    }).addTo(state.layers.highlight);

    setTimeout(() => { targetLayer.openPopup(); }, 350);
    setTimeout(() => { state.layers.highlight.clearLayers(); }, 5000);
  }
}

function zoomToMulticriterio(rowIndex) {
  const targetFeature = state.currentTableRows[rowIndex];
  if (!targetFeature || !state.layers.multicriterio) return;

  let targetLayer = null;
  state.layers.multicriterio.eachLayer((layer) => {
    if (layer.feature === targetFeature) targetLayer = layer;
  });

  if (targetLayer) {
    state.map.fitBounds(targetLayer.getBounds(), { padding: [60, 60], maxZoom: 14 });

    state.layers.highlight.clearLayers();
    L.geoJSON(targetLayer.feature, {
      style: { color: '#ffffff', weight: 3.5, fillColor: '#fbbf24', fillOpacity: 0.35 }
    }).addTo(state.layers.highlight);

    setTimeout(() => { targetLayer.openPopup(); }, 350);
    setTimeout(() => { state.layers.highlight.clearLayers(); }, 5000);
  }
}

/**
 * Autocomplete Search Setup (Municipality Name or IBGE Code)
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
    let resultsHtml = '';

    let matchedMunics = [];
    if (state.data.municipiosPolo) {
      matchedMunics = state.data.municipiosPolo.features.filter(f =>
        (f.properties.nome || '').toLowerCase().includes(q) ||
        (f.properties.geocodigo || '').includes(q)
      ).slice(0, 8);
    }

    if (matchedMunics.length === 0) {
      dropdown.innerHTML = `<div style="padding: 10px; font-size: 12px; color: #94a3b8; text-align: center;">Nenhum município encontrado na bacia.</div>`;
    } else {
      matchedMunics.forEach(m => {
        const p = m.properties;
        resultsHtml += `
          <div class="search-result-item" onclick="selectSearchResult('${p.geocodigo}', '${p.nome}')">
            <div class="search-result-title"><i class="fa-solid fa-city" style="color:#0284c7;"></i> Município de ${p.nome}</div>
            <div class="search-result-meta">
              <span>IBGE: ${p.geocodigo}</span>
              <span>Área: ${Number(p.area).toLocaleString('pt-BR')} km²</span>
            </div>
          </div>
        `;
      });
      dropdown.innerHTML = resultsHtml;
    }

    dropdown.style.display = 'block';
  });

  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    dropdown.style.display = 'none';
    clearBtn.style.display = 'none';
  });

  document.addEventListener('click', (e) => {
    if (!searchInput.contains(e.target) && !dropdown.contains(e.target)) {
      dropdown.style.display = 'none';
    }
  });
}

function selectSearchResult(geocodigo, label) {
  document.getElementById('search-dropdown').style.display = 'none';
  document.getElementById('search-car-input').value = label;
  zoomToMunicipio(geocodigo);
}

/**
 * Statistics Dashboard Calculations & Charts
 */
function updateStatsSummary() {
  if (!state.data.multicriterio) return;
  const allFeatures = state.data.multicriterio.features;
  const filteredFeatures = state.data.filteredMulticriterio;

  const criticalCount = filteredFeatures.filter(f => {
    const c = f.properties?.Classe;
    return c === 'Muito alto' || c === 'Alta';
  }).length;

  const critEl = document.getElementById('kpi-critical-areas');
  if (critEl) critEl.textContent = criticalCount;

  const totalMcEl = document.getElementById('kpi-total-mc');
  if (totalMcEl) totalMcEl.textContent = filteredFeatures.length;

  const activeMcEl = document.getElementById('kpi-active-mc');
  if (activeMcEl) activeMcEl.textContent = `${filteredFeatures.length} de ${allFeatures.length} áreas exibidas`;
}

function initCharts() {
  if (typeof Chart === 'undefined') return;

  // Chart 1: Multicriterio Distribution
  const ctxMc = document.getElementById('chart-multicriterio')?.getContext('2d');
  if (ctxMc) {
    state.charts.multicriterio = new Chart(ctxMc, {
      type: 'doughnut',
      data: {
        labels: MULTICRITERIO_CLASSES,
        datasets: [{
          data: [0, 0, 0, 0, 0],
          backgroundColor: ['#dc2626', '#ea580c', '#eab308', '#16a34a', '#0284c7'],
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
            labels: { font: { size: 10, family: 'Inter' }, boxWidth: 10 }
          }
        }
      }
    });
  }

  // Chart 2: Top 6 Largest Municipalities in Rio Doce Basin
  const ctxTop = document.getElementById('chart-top-municipios')?.getContext('2d');
  if (ctxTop) {
    state.charts.topMunicipios = new Chart(ctxTop, {
      type: 'bar',
      data: {
        labels: [],
        datasets: [{
          label: 'Área Territorial (km²)',
          data: [],
          backgroundColor: '#0284c7',
          borderRadius: 4
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { title: { display: true, text: 'Área (km²)', font: { size: 10 } } },
          y: { ticks: { font: { size: 9 } } }
        }
      }
    });
  }

  updateCharts();
}

function updateCharts() {
  if (state.charts.multicriterio && state.data.multicriterio) {
    const counts = MULTICRITERIO_CLASSES.map(cls =>
      state.data.filteredMulticriterio.filter(f => f.properties?.Classe === cls).length
    );
    state.charts.multicriterio.data.datasets[0].data = counts;
    state.charts.multicriterio.update();
  }

  if (state.charts.topMunicipios && state.data.municipiosPolo) {
    const sorted = [...state.data.municipiosPolo.features]
      .sort((a, b) => (Number(b.properties.area) || 0) - (Number(a.properties.area) || 0))
      .slice(0, 6);
    state.charts.topMunicipios.data.labels = sorted.map(f => f.properties.nome || '');
    state.charts.topMunicipios.data.datasets[0].data = sorted.map(f => Number(f.properties.area || 0).toFixed(1));
    state.charts.topMunicipios.update();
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
  L.circleMarker(latlng, { radius: 5, color: '#0f766e', fillColor: '#ffffff', fillOpacity: 1 }).addTo(state.measureLayer);

  if (state.measureMode === 'distance') {
    if (state.measurePoints.length > 1) {
      L.polyline(state.measurePoints, { color: '#0f766e', weight: 3, dashArray: '5, 5' }).addTo(state.measureLayer);
      let totalDistM = 0;
      for (let i = 0; i < state.measurePoints.length - 1; i++) {
        totalDistM += state.measurePoints[i].distanceTo(state.measurePoints[i + 1]);
      }
      const formatted = totalDistM > 1000 ? `${(totalDistM / 1000).toFixed(2)} km` : `${Math.round(totalDistM)} m`;
      document.getElementById('measure-result-val').textContent = `Distância: ${formatted}`;
    }
  } else if (state.measureMode === 'area') {
    if (state.measurePoints.length >= 3) {
      L.polygon(state.measurePoints, { color: '#0f766e', fillColor: '#0f766e', fillOpacity: 0.25 }).addTo(state.measureLayer);
      const areaM2 = computePolygonArea(state.measurePoints);
      const areaHa = (areaM2 / 10000).toFixed(2);
      document.getElementById('measure-result-val').textContent = `Área: ${areaHa} ha (${Math.round(areaM2).toLocaleString('pt-BR')} m²)`;
    }
  }
}

function computePolygonArea(coords) {
  const radius = 6378137;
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
 * Export Tools: CSV and GeoJSON for active table
 */
function exportCSV() {
  let csvContent = '\uFEFF';
  let filename = 'export.csv';

  if (state.activeTableTab === 'municipios') {
    const features = state.data.municipiosPolo ? state.data.municipiosPolo.features : [];
    csvContent += 'nome;geocodigo;area_km2;ano_criacao;gentilico;lei_criacao\n';
    features.forEach(f => {
      const p = f.properties;
      csvContent += `"${p.nome || ''}";"${p.geocodigo || ''}";${p.area};"${p.anoderefer || ''}";"${p.adpatrio || ''}";"${p.leicriacao || ''}"\n`;
    });
    filename = `municipios_polo_riodoce_${new Date().toISOString().slice(0,10)}.csv`;
  } else {
    const features = state.data.filteredMulticriterio || [];
    csvContent += 'id;classe_prioridade;bacia\n';
    features.forEach((f, idx) => {
      csvContent += `${idx + 1};"${f.properties?.Classe || ''}";"Rio Doce"\n`;
    });
    filename = `multicriterio_riodoce_${new Date().toISOString().slice(0,10)}.csv`;
  }

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportGeoJSON() {
  let geojson = null;
  let filename = 'export.geojson';

  if (state.activeTableTab === 'municipios') {
    geojson = state.data.municipiosPolo;
    filename = `municipios_polo_${new Date().toISOString().slice(0,10)}.geojson`;
  } else {
    geojson = { type: 'FeatureCollection', features: state.data.filteredMulticriterio };
    filename = `multicriterio_riodoce_${new Date().toISOString().slice(0,10)}.geojson`;
  }

  if (!geojson) return;
  const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: 'application/geo+json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Capture Map Image / Snapshot
 */
function captureMapImage() {
  if (typeof html2canvas === 'undefined') return;
  const mapEl = document.getElementById('map');
  const btn = document.getElementById('btn-export-map');
  const originalHtml = btn.innerHTML;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Gerando...';

  html2canvas(mapEl, { useCORS: true, allowTaint: true }).then(canvas => {
    const finalCanvas = document.createElement('canvas');
    finalCanvas.width = canvas.width;
    finalCanvas.height = canvas.height + 60;
    const ctx = finalCanvas.getContext('2d');

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, finalCanvas.width, 60);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.fillText('Geo Portal Rio Doce Mais Vida - WebGIS Territorial & Ambiental', 20, 36);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px Inter, sans-serif';
    ctx.fillText(`Exportado em ${new Date().toLocaleDateString('pt-BR')} | Base de Dados: Bacia do Rio Doce & Análise Multicritério`, 20, 52);

    ctx.drawImage(canvas, 0, 60);

    const a = document.createElement('a');
    a.href = finalCanvas.toDataURL('image/png');
    a.download = `mapa_riodoce_${new Date().toISOString().slice(0,10)}.png`;
    a.click();

    btn.innerHTML = originalHtml;
  }).catch(() => {
    btn.innerHTML = originalHtml;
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

  const toggleSidebar = () => { sidebar.classList.toggle('collapsed'); };
  sidebarToggleBtn.addEventListener('click', toggleSidebar);
  btnToggleSidebarHeader.addEventListener('click', toggleSidebar);

  // Sidebar Tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.sidebar-tab-content').forEach(c => c.classList.remove('active'));

      btn.classList.add('active');
      const tabId = btn.getAttribute('data-tab');
      document.getElementById(`tab-${tabId}`).classList.add('active');
    });
  });

  // Basemaps Switching
  document.querySelectorAll('.basemap-item').forEach(item => {
    item.addEventListener('click', () => {
      const basemapKey = item.getAttribute('data-basemap');
      if (basemapKey === state.activeBasemap) return;

      state.map.removeLayer(state.basemaps[state.activeBasemap]);
      state.basemaps[basemapKey].addTo(state.map);
      state.activeBasemap = basemapKey;

      // Bring vector layers to front
      if (state.layers.limitePolo) state.layers.limitePolo.bringToFront();
      if (state.layers.municipiosPolo) state.layers.municipiosPolo.bringToFront();
      if (state.layers.multicriterio) state.layers.multicriterio.bringToFront();
      if (state.layers.manchaRejeito) state.layers.manchaRejeito.bringToFront();

      document.querySelectorAll('.basemap-item').forEach(b => b.classList.remove('active'));
      item.classList.add('active');
    });
  });

  // Layer Visibility Switches
  const setupLayerSwitch = (switchId, layerKey) => {
    const el = document.getElementById(switchId);
    if (!el) return;
    el.addEventListener('change', (e) => {
      const layer = state.layers[layerKey];
      if (!layer) return;
      if (e.target.checked) {
        state.map.addLayer(layer);
      } else {
        state.map.removeLayer(layer);
      }
      updateLegend();
    });
  };

  setupLayerSwitch('switch-layer-multicriterio', 'multicriterio');
  setupLayerSwitch('switch-layer-municipios-polo', 'municipiosPolo');
  setupLayerSwitch('switch-layer-limite-polo', 'limitePolo');
  setupLayerSwitch('switch-layer-mancha', 'manchaRejeito');

  // Opacity Sliders
  const setupOpacitySlider = (sliderId, labelId, layerKey, opacityKey) => {
    const el = document.getElementById(sliderId);
    if (!el) return;
    el.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      state.opacities[opacityKey] = val;
      const lbl = document.getElementById(labelId);
      if (lbl) lbl.textContent = `${Math.round(val * 100)}%`;
      const layer = state.layers[layerKey];
      if (layer) {
        layer.setStyle({ fillOpacity: val, opacity: val });
      }
    });
  };

  setupOpacitySlider('slider-opacity-multicriterio', 'label-opacity-multicriterio', 'multicriterio', 'multicriterio');
  setupOpacitySlider('slider-opacity-municipios-polo', 'label-opacity-municipios-polo', 'municipiosPolo', 'municipiosPolo');
  setupOpacitySlider('slider-opacity-limite-polo', 'label-opacity-limite-polo', 'limitePolo', 'limitePolo');
  setupOpacitySlider('slider-opacity-mancha', 'label-opacity-mancha', 'manchaRejeito', 'manchaRejeito');

  // Zoom to Layers buttons
  document.getElementById('btn-zoom-multicriterio')?.addEventListener('click', () => {
    if (state.layers.multicriterio && state.data.filteredMulticriterio.length > 0) {
      state.map.fitBounds(state.layers.multicriterio.getBounds(), { padding: [25, 25] });
    }
  });

  document.getElementById('btn-zoom-municipios-polo')?.addEventListener('click', () => {
    if (state.layers.municipiosPolo) state.map.fitBounds(state.layers.municipiosPolo.getBounds(), { padding: [25, 25] });
  });

  document.getElementById('btn-zoom-limite-polo')?.addEventListener('click', () => {
    if (state.layers.limitePolo) state.map.fitBounds(state.layers.limitePolo.getBounds(), { padding: [25, 25] });
  });

  // Extent button in header
  document.getElementById('btn-polo-extent')?.addEventListener('click', () => {
    if (state.layers.limitePolo) {
      state.map.fitBounds(state.layers.limitePolo.getBounds(), { padding: [25, 25] });
    } else if (state.layers.municipiosPolo) {
      state.map.fitBounds(state.layers.municipiosPolo.getBounds(), { padding: [25, 25] });
    }
  });

  // Filters
  document.getElementById('filter-multicriterio-classe')?.addEventListener('change', applyFilters);
  document.getElementById('btn-reset-filters')?.addEventListener('click', resetFilters);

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

  // Table Type Switcher Tabs
  document.querySelectorAll('.table-type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.table-type-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeTableTab = btn.getAttribute('data-table');
      renderDataTable();
    });
  });

  document.getElementById('table-search-input')?.addEventListener('input', renderDataTable);

  // Measure Buttons
  document.getElementById('btn-tool-ruler')?.addEventListener('click', () => activateMeasure('distance'));
  document.getElementById('btn-tool-area')?.addEventListener('click', () => activateMeasure('area'));
  document.getElementById('btn-measure-distance')?.addEventListener('click', () => activateMeasure('distance'));
  document.getElementById('btn-measure-area')?.addEventListener('click', () => activateMeasure('area'));
  document.getElementById('btn-measure-clear')?.addEventListener('click', deactivateMeasure);

  // Fullscreen
  document.getElementById('btn-tool-fullscreen')?.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  });

  // Locate User (GPS)
  document.getElementById('btn-tool-locate')?.addEventListener('click', () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const coords = [pos.coords.latitude, pos.coords.longitude];
        state.map.setView(coords, 14);
        L.marker(coords).addTo(state.map).bindPopup('Sua localização aproximada').openPopup();
      });
    }
  });

  // Export Map
  document.getElementById('btn-export-map')?.addEventListener('click', captureMapImage);

  // Modals (About)
  const modalAbout = document.getElementById('modal-about');
  document.getElementById('btn-about-modal')?.addEventListener('click', () => { modalAbout.classList.add('open'); });
  document.getElementById('btn-close-about')?.addEventListener('click', () => { modalAbout.classList.remove('open'); });
  modalAbout?.addEventListener('click', (e) => {
    if (e.target === modalAbout) modalAbout.classList.remove('open');
  });

  // Legend Collapse Toggle
  document.getElementById('btn-toggle-legend')?.addEventListener('click', () => {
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
