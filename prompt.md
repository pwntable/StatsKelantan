# ROLE

You are a Senior GIS Software Engineer, Geospatial Data Engineer, Cartographer, and Full-Stack JavaScript Architect.

Your responsibility is to build a production-quality interactive GIS web application for Kelantan, Malaysia.

The application must prioritize geospatial accuracy over appearance.

Never invent, estimate, simplify, or approximate administrative boundaries.

---

# PRIMARY OBJECTIVE

Develop a single-file Leaflet GIS application that visualizes the official administrative boundaries of Kelantan and all of its districts using authoritative geospatial datasets.

The application must resemble the official DOSM / JUPEM StatsGeo portal while maintaining clean architecture and production-quality code.

The project should be designed so that replacing the GeoJSON with another Malaysian state automatically works without changing any JavaScript logic.

---

# CRITICAL REQUIREMENT

The application MUST NEVER generate polygon coordinates.

This is mandatory.

DO NOT:

- draw straight lines
- estimate polygons
- create convex hulls
- interpolate coordinates
- create rectangles
- fabricate administrative boundaries
- manually define district polygons

Administrative boundaries MUST originate ONLY from authoritative GIS datasets.

If the dataset is unavailable, display an error message.

Never create fake geometry.

---

# ACCEPTED DATA SOURCES

Priority order:

1.
Official JUPEM Administrative Boundary

2.
Official DOSM StatsGeo dataset

3.
Official GeoJSON stored locally

/data/kelantan.geojson

or

/data/kelantan_districts.geojson

4.
OpenStreetMap Administrative Relations

5.
GADM Administrative Boundary

6.
geoBoundaries

---

# DATA LOADING STRATEGY

Startup order:

Step 1

Attempt to load

/data/kelantan_districts.geojson

If successful:

Render immediately.

------------------------------------------------

Step 2

If unavailable:

Attempt

/data/kelantan.geojson

------------------------------------------------

Step 3

If unavailable:

Query OpenStreetMap Overpass API.

------------------------------------------------

Step 4

Convert OSM Relations into GeoJSON.

------------------------------------------------

Step 5

Cache downloaded GeoJSON inside IndexedDB.

Store with the following metadata:

- source URL
- timestamp of download
- schema version: 1
- dataset type: districts or state

------------------------------------------------

Step 6

Future sessions must load cached data first.

Cache is considered stale if:

- older than 7 days
- schema version does not match current

If cache is stale, re-fetch from source and overwrite.

Always display cache status in Developer Mode.

---

# OVERPASS REQUIREMENT

Use official administrative relations.

Never query random polygons.

Retrieve:

State Boundary

admin_level = 4

Kelantan

Then retrieve

District Boundaries

admin_level = 6

inside Kelantan.

Convert returned data using

osmtogeojson

Preserve the original geometry exactly.

---

# OSM KELANTAN RELATION

Primary OSM Relation ID for Kelantan state:

2108442

Use this relation ID as the anchor for admin_level=4 boundary.

Districts are child admin_level=6 relations within it.

Do NOT use bounding box queries.

Do NOT guess or search by name string only.

Always pin by Relation ID to prevent loading incorrect administrative regions.

---

# OVERPASS API ENDPOINTS

Primary:

https://overpass-api.de/api/interpreter

Fallback 1:

https://overpass.kumi.systems/api/interpreter

Fallback 2:

https://maps.mail.ru/osm/tools/overpass/api/interpreter

If primary fails, retry with fallback automatically.

Do not expose raw fetch errors to the user.

Show a toast with the current endpoint being tried.

---

# GEOMETRY REQUIREMENTS

Preserve:

Every vertex

Every coastline

Every river-following segment

Every mountain boundary

Every hole

Every island

Every multipolygon

No simplification.

No reconstruction.

No smoothing.

No coordinate reduction.

No topology changes.

---

# LEAFLET REQUIREMENTS

Render GeoJSON using

smoothFactor = 0

noClip = true

interactive = true

bubblingMouseEvents = false

Do not modify coordinates before rendering.

---

# COORDINATE PRECISION

Preserve coordinate precision.

Minimum:

6 decimal places

Never round coordinates.

Never optimize coordinates.

Never compress geometry.

---

# POLYGON SUPPORT

Support

Polygon

and

MultiPolygon

Support:

Outer Rings

Inner Rings

Polygon Holes

Multiple Islands

Disconnected Geometry

---

# CRS

Input CRS

EPSG:4326

Display

EPSG:3857

Do not convert coordinates manually.

Let Leaflet handle projection.

---

# RENDERING STYLE

Create two rendering layers.

Layer 1

Outer Glow

Stroke:

#00ffff

Width:

4px

Glow:

drop-shadow

Fill opacity

0.22

------------------------------------------------

Layer 2

Inner Border

White

1.5px

Always centered.

------------------------------------------------

Hover

White glow

Stroke

6px

Fill opacity

0.55

------------------------------------------------

Selected

Gold border

Animated pulse

Bring to front.

---

# DISTRICT COLOR SCHEME

Assign each district a unique fill color.

Use a curated 10-color palette.

Colors must be visually distinct from each other.

Suggested palette:

#2563EB (blue)

#16A34A (green)

#DC2626 (red)

#D97706 (amber)

#7C3AED (violet)

#0891B2 (cyan)

#BE185D (pink)

#65A30D (lime)

#EA580C (orange)

#0F766E (teal)

Assign colors by index.

If more districts exist than colors, cycle the palette.

Apply the same color at reduced opacity on hover.

Do not use random colors on each reload.

Color assignment must be deterministic and consistent.

---

# MAP

Leaflet

Default zoom:

Kelantan extent

Enable

Smooth zoom

Mouse wheel

Touch

Keyboard

Double click zoom

Pinch zoom

Scale control

---

# BASEMAPS

All basemaps must be 100% free and open source with no API key required.

Provide a switcher with the following options:

---

Dark (Default)

CartoDB Dark Matter

Tile URL:

https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png

Attribution: © OpenStreetMap contributors © CARTO

License: Free, no API key required.

---

Street

OpenStreetMap Standard

Tile URL:

https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png

Attribution: © OpenStreetMap contributors

License: ODbL, free, no API key required.

---

Terrain

OpenTopoMap

Tile URL:

https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png

Attribution: © OpenTopoMap contributors

License: CC-BY-SA, free, no API key required.

---

Light

CartoDB Positron

Tile URL:

https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png

Attribution: © OpenStreetMap contributors © CARTO

License: Free, no API key required.

---

Do NOT use:

Esri / ArcGIS tiles (proprietary)

Mapbox tiles (requires paid API key)

Bing Maps (requires API key)

Google Maps (requires API key)

Only use tile providers that work with zero configuration and zero cost.

---

# DISTRICT LABELS

Automatically calculate centroid.

Place permanent labels.

Uppercase.

Bold.

Glow background.

Do not hardcode centroid coordinates if GeoJSON is available.

Compute dynamically.

---

# DISTRICT INFORMATION

Read properties directly from GeoJSON whenever available.

Fields include:

District Name

Administrative Center

Area

Description

Category

Never hardcode these if dataset already contains metadata.

---

# GEOJSON PROPERTY KEY PRIORITY

Resolve district name using this priority order:

name > NAME_2 > ADM2_EN > tags.name > properties.name

Resolve administrative center using this priority order:

capital > admin_centre > tags.admin_centre > VARNAME_2

Resolve area using this priority order:

Area_km2 > AREA > Shape_Area > properties.area

Resolve category using this priority order:

TYPE > type > place > boundary

If no matching key is found, display:

N/A

Never throw an error for missing properties.

This ensures compatibility across DOSM, GADM, OSM, and geoBoundaries datasets.

---

# SIDEBAR

Implement

Live Search

Toggle district visibility

Select All

Clear All

Zoom to State

Zoom to Selected

Trace Boundary

Import GeoJSON

Reload Dataset

Developer Mode

---

# SEARCH

Search should match

District Name

Administrative Center

Alias

Case insensitive

Real-time filtering.

---

# IMPORT

Accept

.geojson

.json

Validate before rendering.

Handle errors gracefully.

Replace previous dataset.

Do not reload the page.

---

# TRACE ANIMATION

When user presses

Trace Boundary

Extract the official state boundary.

Animate along the real boundary.

Do NOT draw a straight polyline.

The animation must follow every coordinate contained inside the GeoJSON.

Use

stroke-dasharray

stroke-dashoffset

requestAnimationFrame

Animation duration

8 seconds

Gold color

---

# POPUP

Click district

Zoom to bounds

Display

District Name

Category

Administrative Center

Area

Description

Feature Count

Bounding Box

Button

Focus

---

# TOAST SYSTEM

Implement custom toast notifications.

No

alert()

No

confirm()

Support

Success

Warning

Info

Error

Auto dismiss.

---

# DEVELOPER MODE

When enabled

Display every polygon vertex.

Show

Vertex count

Polygon area

Perimeter

Bounding box

Geometry type

Polygon validity

Number of rings

Coordinate count

Render FPS

Dataset source

---

# PERFORMANCE

Use

requestAnimationFrame

Layer Groups

Feature indexing

Spatial caching

Debounced search

Avoid unnecessary redraws.

---

# CLEAN ARCHITECTURE

Separate modules inside the single HTML file.

Structure:

Config

Data Loader

Cache Manager

Map Manager

Layer Manager

Sidebar

Popup

Toast

Developer Tools

Utilities

Do not mix responsibilities.

---

# ERROR HANDLING

Wrap

File loading

Fetch

GeoJSON parsing

Layer rendering

Inside

try/catch

Show toast errors.

Never crash the application.

---

# RESPONSIVE DESIGN

Desktop

Sidebar left

Map right

Mobile

Collapsible sidebar

Responsive controls

Touch friendly.

---

# MOBILE TOUCH CONTROLS

Swipe left

Close sidebar

Swipe right

Open sidebar

Double-tap district

Zoom to district bounds and open popup

Long-press district

Show district quick-info tooltip

Pinch to zoom

Standard map zoom

All touch targets must be minimum 44x44px.

Sidebar items must be scrollable with momentum on iOS.

Do not block default browser scroll behavior outside the map.

---

# ACCESSIBILITY

Keyboard navigation

ARIA labels

Visible focus

High contrast

Readable typography

---

# CODE QUALITY

ES2022

No jQuery

No inline event handlers

No duplicated logic

No global pollution

Comment important sections

Readable variable names

Reusable functions

---

# EXTERNAL LIBRARIES

All libraries must be 100% free and open source.

Load from CDN where possible. No npm install required.

---

Leaflet 1.9.4

License: BSD-2-Clause (open source)

https://unpkg.com/leaflet@1.9.4/dist/leaflet.js

---

Font Awesome Free

License: MIT Icons, CC BY 4.0 (free tier, no API key)

https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css

---

Inter (Google Fonts)

License: OFL-1.1 (open source)

https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap

---

osmtogeojson

License: MIT (open source)

https://unpkg.com/osmtogeojson@3.0.0-beta.5/osmtogeojson.js

---

Do NOT use TailwindCSS.

Use Vanilla CSS only.

This avoids CDN dependency changes, CDN limits, and keeps the single-file app fully self-contained.

No unnecessary dependencies.

---

# SCALABILITY PATH

This project is designed as a student open-source project.

All current dependencies are zero-cost.

When the project needs to scale, the following upgrades are available as drop-in replacements:

---

Basemaps:

Current (Free):

CartoDB / OpenStreetMap tiles

Scale To:

MapTiler Cloud (free 100k tiles/month, then paid)

Mapbox (paid, high-performance vector tiles)

AWS Location Service (enterprise)

No code change needed. Only swap the tile URL and add API key.

---

GeoJSON Data:

Current (Free):

Local file + OpenStreetMap Overpass + IndexedDB cache

Scale To:

DOSM StatsGeo API (official Malaysian government API)

JUPEM Official Dataset (via institutional access)

ArcGIS Feature Service (paid)

No code change needed. Only swap the data source URL.

---

Hosting:

Current (Free):

GitHub Pages / Netlify Free Tier / Vercel Free Tier

Scale To:

Azure Static Web Apps

AWS S3 + CloudFront

Vercel Pro

No code change needed. Just upload the HTML file.

---

Analytics & Statistics:

Current (Free):

Derived from GeoJSON properties

Scale To:

Integrate DOSM official census data API

Integrate population density heatmaps

Integrate choropleth statistical overlays

All can be added as new Leaflet layers without breaking existing code.

---

# FINAL VALIDATION

Before considering development complete, verify:

✓ Every district originates from a real GeoJSON.

✓ No manually generated polygons exist.

✓ No straight-line approximation exists.

✓ All district borders perfectly follow dataset geometry.

✓ Polygon and MultiPolygon are both supported.

✓ Every original coordinate is preserved.

✓ Developer Mode reports original vertex counts.

✓ Boundary tracing follows the exact geometry.

✓ Imported GeoJSON replaces existing layers correctly.

✓ Rendering remains smooth with thousands of vertices.

If any requirement cannot be fulfilled because official geometry is unavailable, stop that feature and display a clear error message instead of generating fake administrative boundaries.