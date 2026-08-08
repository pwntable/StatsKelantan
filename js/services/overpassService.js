import { KELANTAN_OSM_RELATION_ID, OVERPASS_ENDPOINTS } from '../config.js';
import { ToastManager } from '../utils/toast.js';

export class OverpassService {
  static async fetchKelantanBoundaries() {
    const query = `
      [out:json][timeout:25];
      rel(${KELANTAN_OSM_RELATION_ID});
      out body;
      >;
      out skel qt;
    `;

    for (let i = 0; i < OVERPASS_ENDPOINTS.length; i++) {
      const endpoint = OVERPASS_ENDPOINTS[i];
      try {
        ToastManager.show(`Mengambil sempadan rasmi dari OSM Overpass (${i + 1}/${OVERPASS_ENDPOINTS.length})...`, 'info');
        
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `data=${encodeURIComponent(query)}`
        });

        if (response.ok) {
          const osmData = await response.json();
          if (window.osmtogeojson && osmData) {
            const geojson = window.osmtogeojson(osmData);
            ToastManager.show('Sempadan rasmi OSM berjaya dimuatkan!', 'success');
            return geojson;
          }
        }
      } catch (e) {
        console.warn(`Gagal mengambil data dari Overpass API [${endpoint}]:`, e);
      }
    }

    ToastManager.show('Gagal menghubungi pelayan Overpass API OSM.', 'warning');
    return null;
  }
}
