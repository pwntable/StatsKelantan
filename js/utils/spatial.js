/**
 * Spatial Calculations & Turf.js Utilities
 */

/**
 * Calculates dynamic polygon centroid lat/lng coordinates using Turf.js if available,
 * falling back to Leaflet bounds center.
 */
export function getFeatureCentroid(feature, layer) {
  if (window.turf && feature) {
    try {
      const centroid = window.turf.centroid(feature);
      const [lng, lat] = centroid.geometry.coordinates;
      return [lat, lng];
    } catch (e) {
      console.warn('Error calculating centroid via Turf:', e);
    }
  }

  if (layer && layer.getBounds) {
    const center = layer.getBounds().getCenter();
    return [center.lat, center.lng];
  }

  return [5.45, 102.15];
}

/**
 * Calculates feature area in square kilometers (km²).
 */
export function calculateFeatureAreaKm2(feature) {
  if (window.turf && feature) {
    try {
      const areaM2 = window.turf.area(feature);
      return (areaM2 / 1000000).toFixed(2);
    } catch (e) {
      console.warn('Error calculating area via Turf:', e);
    }
  }
  return 'N/A';
}

/**
 * Counts total polygon vertices in a GeoJSON dataset or Feature.
 */
export function countGeoJSONVertices(geojson) {
  let vertexCount = 0;
  if (!geojson) return 0;

  const countCoords = (coords) => {
    if (!Array.isArray(coords)) return;
    if (typeof coords[0] === 'number') {
      vertexCount++;
    } else {
      coords.forEach(countCoords);
    }
  };

  if (geojson.type === 'FeatureCollection') {
    geojson.features.forEach(f => countCoords(f.geometry?.coordinates));
  } else if (geojson.type === 'Feature') {
    countCoords(geojson.geometry?.coordinates);
  } else if (geojson.coordinates) {
    countCoords(geojson.coordinates);
  }

  return vertexCount;
}

/**
 * Checks if a point [lat, lng] is inside a GeoJSON Feature polygon using Turf.js.
 */
export function isPointInFeature(lat, lng, feature) {
  if (window.turf && feature) {
    try {
      const point = window.turf.point([lng, lat]);
      return window.turf.booleanPointInPolygon(point, feature);
    } catch (e) {
      return false;
    }
  }
  return false;
}

/**
 * Extracts coordinate list for boundary tracing animation.
 */
export function extractBoundaryLatLngs(geojson) {
  const latLngs = [];
  const processCoords = (coords) => {
    if (!Array.isArray(coords)) return;
    if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
      latLngs.push([coords[1], coords[0]]);
    } else {
      coords.forEach(processCoords);
    }
  };

  if (geojson.type === 'FeatureCollection') {
    geojson.features.forEach(f => processCoords(f.geometry?.coordinates));
  } else if (geojson.geometry) {
    processCoords(geojson.geometry.coordinates);
  }

  return latLngs;
}
