/**
 * KELANTAN MUKIM & LOCATION CENTROIDS DICTIONARY & GIS CONFIG
 */
export const LOCATION_COORDINATES = {
  // Jajahan Centroids
  'Kota Bharu': [6.1254, 102.2381],
  'Kota Bharu Utara': [6.1400, 102.2450],
  'Kota Bharu Selatan': [6.0400, 102.2200],
  'Kota Bharu Timur': [6.1000, 102.3000],
  'Kuala Krai': [5.5333, 102.2000],
  'Tanah Merah': [5.8167, 102.1500],
  'Tumpat': [6.1969, 102.1683],
  'Machang': [5.7667, 102.2167],
  'Pasir Puteh': [5.8333, 102.4000],
  'Jeli': [5.6978, 101.8451],
  'Gua Musang': [4.8833, 101.9667],
  'Bachok': [6.0667, 102.4000],
  'Pasir Mas': [6.0439, 102.1435],

  // Mukim & Sub-locations (Kota Bharu)
  'Kg Puteh': [6.1150, 102.2400],
  'LRA Kg Puteh': [6.1150, 102.2400],
  'Wakaf Siku': [6.1180, 102.2450],
  'Lundang': [6.1050, 102.2600],
  'Kubang Kerian': [6.0833, 102.2833],
  'Pengkalan Chepa': [6.1750, 102.2850],
  'Kedai Buloh': [6.1920, 102.2600],
  'Kok Lanas': [5.9080, 102.2350],
  'Melor': [6.0300, 102.2980],
  'Merbau Chondong': [5.7800, 102.2000],
  'LRA Merbau Chondong': [5.7800, 102.2000],

  // Mukim & Sub-locations (Kuala Krai)
  'LRA Tualang 1': [5.5600, 102.2200],
  'Kg Tualang': [5.5600, 102.2200],
  'Guchil': [5.5450, 102.2050],
  'LRA Pahi': [5.4800, 102.2100],
  'Bukit Sireh': [5.5100, 102.2300],
  'Sungai Durian': [5.4500, 102.2400],
  'Pahi': [5.4800, 102.2100],

  // Mukim & Sub-locations (Tanah Merah)
  'Kg Belimbing': [5.7900, 102.1200],
  'Chawas': [5.8400, 102.1600],
  'Jelatok': [5.8200, 102.1800],
  'Bukit Merah': [5.8050, 102.1400],
  'LRA Bukit Remah': [5.8300, 102.1400],
  'Bechah Laut': [5.7700, 102.0800],

  // Mukim & Sub-locations (Tumpat)
  'Geting': [6.2200, 102.1100],
  'Kg Pantai Geting': [6.2250, 102.1050],
  'Pengkalan Kubor': [6.2300, 102.1300],
  'Wakaf Bharu': [6.1167, 102.2000],

  // Mukim & Sub-locations (Machang & Pasir Puteh)
  'Pulai Chondong': [5.8700, 102.2300],
  'Labok': [5.8200, 102.2200],
  'Temangan': [5.7000, 102.1500],
  'Selising': [5.9000, 102.3200],
  'Bukit Abal': [5.8700, 102.3500],
  'Jeram': [5.8100, 102.3800],
  'Jeli Lama': [5.7100, 101.8400]
};

export const DEFAULT_MAP_CENTER = [5.45, 102.15];
export const DEFAULT_MAP_ZOOM = 9;

// Deterministic 10-color district palette according to GIS specification
export const DISTRICT_PALETTE = [
  '#2563EB', // Blue
  '#16A34A', // Green
  '#DC2626', // Red
  '#D97706', // Amber
  '#7C3AED', // Violet
  '#0891B2', // Cyan
  '#BE185D', // Pink
  '#65A30D', // Lime
  '#EA580C', // Orange
  '#0F766E'  // Teal
];

// OpenStreetMap Kelantan State Primary Relation ID
export const KELANTAN_OSM_RELATION_ID = 2108442;

// Primary & Fallback Overpass API Endpoints
export const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
];

export const SCHEMA_VERSION = 1;
export const CACHE_EXPIRY_DAYS = 7;
