import L from 'leaflet';

/**
 * Base map layers for every map in the app.
 *
 * Why not CARTO any more: CARTO's free basemaps now return an
 * "API KEY REQUIRED" watermark instead of the map. That was the "expired map".
 *
 * Everything below works with NO API key:
 *   - Satellite  : Esri World Imagery + place labels (default; shows the actual campus
 *                  buildings, best for drawing geofences and for students to find themselves)
 *   - Street map : OpenStreetMap (most detailed streets/buildings)
 *   - Backup     : Esri World Street Map, used automatically if a layer keeps failing
 *
 * Optional: set VITE_MAPTILER_KEY (free account at maptiler.com) to add
 * an "HD satellite" layer with sharper imagery and labels.
 */

export const MMSU_GREEN = '#145c0e';
export const MMSU_GREEN_DARK = '#0c4b05';
export const MMSU_GOLD = '#ffb800';

const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';

const PROVIDERS = {
  satellite: {
    label: 'Satellite',
    fallback: 'streets',
    create: () =>
      L.layerGroup([
        L.tileLayer(`${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`, {
          maxZoom: 20,
          maxNativeZoom: 19,
          attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics'
        }),
        L.tileLayer(`${ESRI}/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}`, {
          maxZoom: 20,
          maxNativeZoom: 19
        })
      ])
  },
  streets: {
    label: 'Street map',
    fallback: 'backup',
    create: () =>
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 20,
        maxNativeZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      })
  },
  backup: {
    label: null, // not shown in the switcher; only used when another layer fails
    create: () =>
      L.tileLayer(`${ESRI}/World_Street_Map/MapServer/tile/{z}/{y}/{x}`, {
        maxZoom: 20,
        maxNativeZoom: 19,
        attribution: 'Tiles &copy; Esri'
      })
  }
};

const MAPTILER_KEY = import.meta.env.VITE_MAPTILER_KEY;
if (MAPTILER_KEY) {
  PROVIDERS.satelliteHd = {
    label: 'Satellite (HD)',
    fallback: 'satellite',
    create: () =>
      L.tileLayer(`https://api.maptiler.com/maps/hybrid/256/{z}/{x}/{y}.jpg?key=${MAPTILER_KEY}`, {
        maxZoom: 21,
        attribution: '&copy; MapTiler &copy; OpenStreetMap contributors'
      })
  };
}

const STORAGE_KEY = 'tapin_map_layer_v2';

function readPreferredLayer(fallback) {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && PROVIDERS[saved] && PROVIDERS[saved].label) return saved;
  } catch {
    /* storage blocked */
  }
  return fallback;
}

/** Collect every tile layer inside a layer or layer group. */
function tileLayersOf(layer) {
  if (layer instanceof L.TileLayer) return [layer];
  if (layer instanceof L.LayerGroup) return layer.getLayers().filter((l) => l instanceof L.TileLayer);
  return [];
}

/**
 * Adds the base layers + a layer switcher (top-right) to a Leaflet map.
 * @param {L.Map} map
 * @param {{ defaultLayer?: string, switcher?: boolean }} opts
 * @returns {{ setLayer: (key: string) => void }}
 */
export function addBaseLayers(map, { defaultLayer = 'satellite', switcher = true } = {}) {
  const layers = {};
  Object.keys(PROVIDERS).forEach((key) => {
    layers[key] = PROVIDERS[key].create();
  });

  let current = readPreferredLayer(PROVIDERS[defaultLayer] ? defaultLayer : 'satellite');
  layers[current].addTo(map);

  const switchTo = (key) => {
    if (!layers[key] || key === current) return;
    if (map.hasLayer(layers[current])) map.removeLayer(layers[current]);
    layers[key].addTo(map);
    current = key;
  };

  // Automatic fallback: if a layer keeps failing to load, switch to its backup.
  Object.entries(layers).forEach(([key, layer]) => {
    const fallback = PROVIDERS[key].fallback;
    if (!fallback) return;
    let errors = 0;
    tileLayersOf(layer).forEach((tl) => {
      tl.on('tileerror', () => {
        errors += 1;
        if (errors === 6 && map.hasLayer(layer)) {
          console.warn(`[map] "${key}" tiles keep failing, switching to "${fallback}".`);
          switchTo(fallback);
        }
      });
      tl.on('tileload', () => {
        errors = 0;
      });
    });
  });

  if (switcher) {
    const baseMaps = {};
    Object.keys(layers).forEach((key) => {
      if (PROVIDERS[key].label) baseMaps[PROVIDERS[key].label] = layers[key];
    });
    L.control.layers(baseMaps, null, { position: 'topright', collapsed: true }).addTo(map);
    map.on('baselayerchange', (e) => {
      const key = Object.keys(layers).find((k) => layers[k] === e.layer);
      if (key) {
        current = key;
        try {
          localStorage.setItem(STORAGE_KEY, key);
        } catch {
          /* ignore */
        }
      }
    });
  }

  return { setLayer: switchTo };
}

/**
 * Free place search (OpenStreetMap Nominatim), biased to Ilocos Norte.
 * Usage policy: light, human-triggered use only (about 1 request/second max).
 */
export async function searchPlaces(query) {
  const q = query.trim();
  if (!q) return [];
  const params = new URLSearchParams({
    q,
    format: 'json',
    limit: '6',
    countrycodes: 'ph',
    viewbox: '120.25,18.70,121.10,17.70',
    bounded: '0'
  });
  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
    headers: { 'Accept-Language': 'en' }
  });
  if (!res.ok) throw new Error('Place search is unavailable right now. You can still drag the map.');
  const data = await res.json();
  return data.map((r) => ({
    name: r.display_name,
    lat: parseFloat(r.lat),
    lng: parseFloat(r.lon)
  }));
}
