import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertTriangle,
  Banknote,
  Building2,
  Bus,
  Car,
  Compass,
  Footprints,
  Fuel,
  GraduationCap,
  Hospital,
  Info,
  Landmark,
  Layers,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  Pill,
  RefreshCw,
  Route as RouteIcon,
  School,
  Search,
  ShoppingBag,
  TrainFront,
  Trees,
  Utensils,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface LatLng {
  lat: number;
  lng: number;
}

const PARVATHIPURAM_CENTER: LatLng = {
  lat: 18.783186,
  lng: 83.427876,
};
const RADIUS_METERS = 15000;
const DEFAULT_ZOOM = 14;
const MAX_OSM_ZOOM = 19;
const MIN_OSM_ZOOM = 2;

type CategoryKey =
  | 'all'
  | 'hospital'
  | 'pharmacy'
  | 'school'
  | 'college'
  | 'restaurant'
  | 'fuel'
  | 'atm'
  | 'bank'
  | 'bus'
  | 'railway'
  | 'shopping'
  | 'government'
  | 'other';

type TravelProfile = 'driving' | 'bike' | 'foot';

interface OsmPlace {
  id: string;
  osmType: string;
  osmId: number;
  name: string;
  address: string;
  location: LatLng;
  category: CategoryKey;
  categoryLabel: string;
  distanceMeters: number;
  tags: Record<string, string>;
}

interface SearchHit {
  id: string;
  name: string;
  subtitle: string;
  location: LatLng;
  distanceMeters: number;
  source: 'poi' | 'nominatim';
  categoryLabel: string;
  zoomHint: number;
}

interface RouteStep {
  instruction: string;
  distanceMeters: number;
  durationSeconds: number;
}

interface RouteSummary {
  destinationName: string;
  destinationAddress: string;
  distanceMeters: number;
  durationSeconds: number;
  profile: TravelProfile;
  steps: RouteStep[];
}

interface LeafletRouteCanvasProps {
  externalDestinationAddress?: string | null;
  externalDestinationLabel?: string | null;
  onClearExternalDestination?: () => void;
}

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

const CATEGORY_META: Array<{
  key: CategoryKey;
  label: string;
  color: string;
}> = [
  { key: 'all', label: 'All Places', color: '#4C1D95' },
  { key: 'hospital', label: 'Hospitals', color: '#DC2626' },
  { key: 'pharmacy', label: 'Medical Shops', color: '#E11D48' },
  { key: 'school', label: 'Schools', color: '#0284C7' },
  { key: 'college', label: 'Colleges', color: '#2563EB' },
  { key: 'restaurant', label: 'Restaurants', color: '#EA580C' },
  { key: 'fuel', label: 'Petrol Stations', color: '#D97706' },
  { key: 'atm', label: 'ATMs', color: '#059669' },
  { key: 'bank', label: 'Banks', color: '#0D9488' },
  { key: 'bus', label: 'Bus Stations', color: '#7C3AED' },
  { key: 'railway', label: 'Railway Stations', color: '#4338CA' },
  { key: 'shopping', label: 'Shopping', color: '#9333EA' },
  { key: 'government', label: 'Govt Offices', color: '#475569' },
  { key: 'other', label: 'Parks & Landmarks', color: '#16A34A' },
];

function getCategoryInfo(key: CategoryKey) {
  return CATEGORY_META.find((c) => c.key === key) || CATEGORY_META[0];
}

function getCategoryIcon(key: CategoryKey, className = 'w-3.5 h-3.5') {
  switch (key) {
    case 'hospital':
      return <Hospital className={className} />;
    case 'pharmacy':
      return <Pill className={className} />;
    case 'school':
      return <School className={className} />;
    case 'college':
      return <GraduationCap className={className} />;
    case 'restaurant':
      return <Utensils className={className} />;
    case 'fuel':
      return <Fuel className={className} />;
    case 'atm':
      return <Banknote className={className} />;
    case 'bank':
      return <Landmark className={className} />;
    case 'bus':
      return <Bus className={className} />;
    case 'railway':
      return <TrainFront className={className} />;
    case 'shopping':
      return <ShoppingBag className={className} />;
    case 'government':
      return <Building2 className={className} />;
    case 'other':
      return <Trees className={className} />;
    default:
      return <Compass className={className} />;
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function haversineMeters(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs} hr ${rem} min` : `${hrs} hr`;
}

function classifyOsmTags(tags: Record<string, string>): {
  category: CategoryKey;
  label: string;
} {
  const amenity = (tags.amenity || '').toLowerCase();
  const shop = (tags.shop || '').toLowerCase();
  const railway = (tags.railway || '').toLowerCase();
  const highway = (tags.highway || '').toLowerCase();
  const office = (tags.office || '').toLowerCase();
  const leisure = (tags.leisure || '').toLowerCase();
  const tourism = (tags.tourism || '').toLowerCase();

  if (amenity === 'hospital' || amenity === 'clinic' || amenity === 'doctors') {
    return {
      category: 'hospital',
      label: amenity === 'hospital' ? 'Hospital' : 'Clinic / Health Center',
    };
  }
  if (amenity === 'pharmacy' || shop === 'chemist' || shop === 'medical_supply') {
    return { category: 'pharmacy', label: 'Medical Shop / Pharmacy' };
  }
  if (amenity === 'school') {
    return { category: 'school', label: 'School' };
  }
  if (amenity === 'college' || amenity === 'university') {
    return {
      category: 'college',
      label: amenity === 'university' ? 'University' : 'College',
    };
  }
  if (
    amenity === 'restaurant' ||
    amenity === 'cafe' ||
    amenity === 'fast_food' ||
    tourism === 'hotel'
  ) {
    return {
      category: 'restaurant',
      label:
        tourism === 'hotel'
          ? 'Hotel'
          : amenity === 'cafe'
          ? 'Cafe'
          : amenity === 'fast_food'
          ? 'Fast Food'
          : 'Restaurant',
    };
  }
  if (amenity === 'fuel') {
    return { category: 'fuel', label: 'Petrol Station' };
  }
  if (amenity === 'atm') {
    return { category: 'atm', label: 'ATM' };
  }
  if (amenity === 'bank') {
    return { category: 'bank', label: 'Bank' };
  }
  if (amenity === 'bus_station' || highway === 'bus_stop') {
    return {
      category: 'bus',
      label: amenity === 'bus_station' ? 'Bus Station' : 'Bus Stop',
    };
  }
  if (railway === 'station' || railway === 'halt') {
    return {
      category: 'railway',
      label: railway === 'station' ? 'Railway Station' : 'Railway Halt',
    };
  }
  if (
    office === 'government' ||
    amenity === 'townhall' ||
    amenity === 'courthouse' ||
    amenity === 'police' ||
    amenity === 'post_office'
  ) {
    return {
      category: 'government',
      label:
        amenity === 'police'
          ? 'Police Station'
          : amenity === 'post_office'
          ? 'Post Office'
          : amenity === 'courthouse'
          ? 'Court'
          : 'Government Office',
    };
  }
  if (shop || amenity === 'marketplace') {
    const cleanShop = (shop || 'shopping')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (m) => m.toUpperCase());
    return { category: 'shopping', label: cleanShop };
  }
  if (leisure === 'park' || leisure === 'garden') {
    return { category: 'other', label: 'Park / Public Space' };
  }
  if (amenity === 'place_of_worship') {
    return { category: 'other', label: 'Place of Worship' };
  }
  return { category: 'other', label: 'Landmark / Public Place' };
}

function buildAddressFromTags(tags: Record<string, string>): string {
  const parts = [
    tags['addr:housename'],
    tags['addr:housenumber'],
    tags['addr:street'],
    tags['addr:suburb'] || tags['addr:neighbourhood'] || tags['addr:locality'],
    tags['addr:city'] || tags['addr:town'] || tags['addr:village'],
    tags['addr:postcode'],
  ].filter(Boolean);
  if (parts.length > 0) return parts.join(', ');
  return 'Parvathipuram area, Andhra Pradesh';
}

function buildOsrmInstruction(step: {
  name?: string;
  maneuver?: { type?: string; modifier?: string };
}): string {
  const type = (step.maneuver?.type || 'continue').replace(/_/g, ' ');
  const mod = step.maneuver?.modifier
    ? ` ${step.maneuver.modifier.replace(/_/g, ' ')}`
    : '';
  const road = step.name ? ` onto ${step.name}` : '';
  const raw = `${type}${mod}${road}`.trim();
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

async function fetchOverpassJson(
  query: string,
  signal?: AbortSignal
): Promise<{ elements?: any[] }> {
  let lastError: Error | null = null;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal,
      });
      if (!resp.ok) {
        lastError = new Error(`Overpass returned HTTP ${resp.status}`);
        continue;
      }
      return (await resp.json()) as { elements?: any[] };
    } catch (err) {
      if (signal?.aborted) throw err;
      lastError = err instanceof Error ? err : new Error('Overpass request failed');
    }
  }
  throw lastError || new Error('Unable to reach OpenStreetMap Overpass API');
}

export function LeafletRouteCanvas({
  externalDestinationAddress,
  externalDestinationLabel,
  onClearExternalDestination,
}: LeafletRouteCanvasProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const radiusCircleRef = useRef<L.Circle | null>(null);
  const originMarkerRef = useRef<L.Marker | null>(null);
  const poiLayerRef = useRef<L.LayerGroup | null>(null);
  const detailLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const poiCacheRef = useRef<Record<string, OsmPlace[]>>({});

  const [activeCenter, setActiveCenter] = useState<LatLng>(PARVATHIPURAM_CENTER);
  const [usingGps, setUsingGps] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [tileWarning, setTileWarning] = useState<string | null>(null);
  const [currentZoom, setCurrentZoom] = useState<number>(DEFAULT_ZOOM);

  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>('all');
  const [allPlaces, setAllPlaces] = useState<OsmPlace[]>([]);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);

  // Detailed Streets & Buildings Overpass Inspector Layer
  const [showDetailedVectorOverlay, setShowDetailedVectorOverlay] = useState(false);
  const [vectorLoading, setVectorLoading] = useState(false);
  const [vectorStats, setVectorStats] = useState<{
    roads: number;
    buildings: number;
    other: number;
  } | null>(null);

  // Street & Location Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);

  // Free OSRM Routing
  const [travelProfile, setTravelProfile] = useState<TravelProfile>('driving');
  const [routeTarget, setRouteTarget] = useState<{
    name: string;
    address: string;
    location: LatLng;
  } | null>(null);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  const filteredPlaces = useMemo(() => {
    if (selectedCategory === 'all') return allPlaces;
    return allPlaces.filter((p) => p.category === selectedCategory);
  }, [allPlaces, selectedCategory]);

  // Ref for callback inside Leaflet popups
  const routeHandlerRef = useRef<
    (target: { name: string; address: string; location: LatLng }) => void
  >(() => {});

  // 1. Initialize genuine Leaflet + OpenStreetMap map centered on Parvathipuram
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [PARVATHIPURAM_CENTER.lat, PARVATHIPURAM_CENTER.lng],
      zoom: DEFAULT_ZOOM,
      minZoom: MIN_OSM_ZOOM,
      maxZoom: MAX_OSM_ZOOM,
      zoomControl: false,
      preferCanvas: true,
    });

    L.control.zoom({ position: 'topright' }).addTo(map);
    L.control.scale({ position: 'bottomleft', imperial: false }).addTo(map);

    let errorCount = 0;
    const osmTileLayer = L.tileLayer(
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
        minZoom: MIN_OSM_ZOOM,
        maxNativeZoom: MAX_OSM_ZOOM,
        maxZoom: MAX_OSM_ZOOM,
        keepBuffer: 2,
        updateWhenIdle: true,
        crossOrigin: true,
      }
    );

    osmTileLayer.on('tileerror', () => {
      errorCount += 1;
      if (errorCount >= 3) {
        setTileWarning(
          'Some OpenStreetMap tiles could not load. Please check your internet connection or zoom/pan gently.'
        );
      }
    });
    osmTileLayer.on('tileload', () => {
      if (errorCount > 0) {
        errorCount = 0;
        setTileWarning(null);
      }
    });
    osmTileLayer.addTo(map);

    // 15 KM boundary circle with fill: false so streets, buildings & labels remain 100% unobstructed
    const circle = L.circle(
      [PARVATHIPURAM_CENTER.lat, PARVATHIPURAM_CENTER.lng],
      {
        radius: RADIUS_METERS,
        color: '#6D28D9',
        weight: 2.5,
        opacity: 0.9,
        dashArray: '8 6',
        fill: false,
        interactive: false,
      }
    ).addTo(map);

    const detailLayer = L.layerGroup().addTo(map);
    const poiLayer = L.layerGroup().addTo(map);
    const routeLayer = L.layerGroup().addTo(map);

    const hubIcon = L.divIcon({
      className: 'custom-osm-hub-pin',
      html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
        <div style="background:#2E1065;color:#FACC15;font-size:11px;font-weight:800;padding:3px 8px;border-radius:8px;white-space:nowrap;box-shadow:0 4px 10px rgba(0,0,0,0.25);border:1px solid rgba(250,204,21,0.5);">Parvathipuram</div>
        <div style="width:14px;height:14px;border-radius:9999px;background:#FACC15;border:3px solid #2E1065;margin-top:3px;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>
      </div>`,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    const originMarker = L.marker(
      [PARVATHIPURAM_CENTER.lat, PARVATHIPURAM_CENTER.lng],
      { icon: hubIcon, zIndexOffset: 500 }
    )
      .bindPopup(
        `<div style="font-family:inherit;min-width:180px;">
          <strong style="color:#1E1338;font-size:13px;">Parvathipuram Town Center</strong><br/>
          <span style="color:#6B6488;font-size:11px;">Andhra Pradesh, India · 15 km service radius</span>
        </div>`
      )
      .addTo(map);

    map.on('zoomend', () => {
      setCurrentZoom(map.getZoom());
    });

    map.on('click', () => {
      setShowDropdown(false);
    });

    mapRef.current = map;
    radiusCircleRef.current = circle;
    originMarkerRef.current = originMarker;
    detailLayerRef.current = detailLayer;
    poiLayerRef.current = poiLayer;
    routeLayerRef.current = routeLayer;

    // Ensure proper tile sizing in responsive containers
    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      radiusCircleRef.current = null;
      originMarkerRef.current = null;
      detailLayerRef.current = null;
      poiLayerRef.current = null;
      routeLayerRef.current = null;
    };
  }, []);

  // 2. Sync activeCenter circle and origin marker when GPS/reset changes
  useEffect(() => {
    const map = mapRef.current;
    const circle = radiusCircleRef.current;
    const originMarker = originMarkerRef.current;
    if (!map || !circle || !originMarker) return;

    circle.setLatLng([activeCenter.lat, activeCenter.lng]);
    originMarker.setLatLng([activeCenter.lat, activeCenter.lng]);

    const label = usingGps ? 'My GPS Location' : 'Parvathipuram';
    const bg = usingGps ? '#0F766E' : '#2E1065';
    const dot = usingGps ? '#5EEAD4' : '#FACC15';
    originMarker.setIcon(
      L.divIcon({
        className: 'custom-osm-hub-pin',
        html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
          <div style="background:${bg};color:#FFFFFF;font-size:11px;font-weight:800;padding:3px 8px;border-radius:8px;white-space:nowrap;box-shadow:0 4px 10px rgba(0,0,0,0.25);">${label}</div>
          <div style="width:14px;height:14px;border-radius:9999px;background:${dot};border:3px solid ${bg};margin-top:3px;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      })
    );

    originMarker.setPopupContent(
      `<div style="font-family:inherit;min-width:180px;">
        <strong style="color:#1E1338;font-size:13px;">${
          usingGps ? 'Your Current GPS Location' : 'Parvathipuram Town Center'
        }</strong><br/>
        <span style="color:#6B6488;font-size:11px;">${activeCenter.lat.toFixed(
          5
        )}, ${activeCenter.lng.toFixed(5)} · 15 km radius</span>
      </div>`
    );
  }, [activeCenter, usingGps]);

  // 3. Load all mapped POIs within 15 KM responsibly in ONE cached Overpass query
  const loadNearbyOsmPlaces = useCallback(
    async (center: LatLng, forceRefresh = false) => {
      const cacheKey = `${center.lat.toFixed(3)},${center.lng.toFixed(3)}`;
      if (!forceRefresh && poiCacheRef.current[cacheKey]) {
        setAllPlaces(poiCacheRef.current[cacheKey]);
        setPlacesError(null);
        return;
      }

      setPlacesLoading(true);
      setPlacesError(null);

      const query = `[out:json][timeout:25];
(
  node["amenity"~"^(hospital|clinic|doctors|pharmacy|school|college|university|restaurant|cafe|fast_food|fuel|atm|bank|bus_station|townhall|courthouse|police|post_office|marketplace|place_of_worship)$"](around:${RADIUS_METERS},${center.lat},${center.lng});
  way["amenity"~"^(hospital|clinic|doctors|pharmacy|school|college|university|restaurant|cafe|fast_food|fuel|atm|bank|bus_station|townhall|courthouse|police|post_office|marketplace|place_of_worship)$"](around:${RADIUS_METERS},${center.lat},${center.lng});
  node["highway"="bus_stop"](around:${RADIUS_METERS},${center.lat},${center.lng});
  node["railway"~"^(station|halt)$"](around:${RADIUS_METERS},${center.lat},${center.lng});
  way["railway"~"^(station|halt)$"](around:${RADIUS_METERS},${center.lat},${center.lng});
  node["shop"](around:${RADIUS_METERS},${center.lat},${center.lng});
  way["shop"](around:${RADIUS_METERS},${center.lat},${center.lng});
  node["office"="government"](around:${RADIUS_METERS},${center.lat},${center.lng});
  way["office"="government"](around:${RADIUS_METERS},${center.lat},${center.lng});
  way["leisure"="park"](around:${RADIUS_METERS},${center.lat},${center.lng});
  node["tourism"="hotel"](around:${RADIUS_METERS},${center.lat},${center.lng});
);
out center 400;`;

      const controller = new AbortController();
      try {
        const data = await fetchOverpassJson(query, controller.signal);
        const elements = data.elements || [];
        const seen: Record<string, boolean> = {};
        const parsed: OsmPlace[] = [];

        for (const el of elements) {
          const lat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
          const lng = typeof el.lon === 'number' ? el.lon : el.center?.lon;
          if (typeof lat !== 'number' || typeof lng !== 'number') continue;

          const uid = `${el.type}/${el.id}`;
          if (seen[uid]) continue;
          seen[uid] = true;

          const tags: Record<string, string> = el.tags || {};
          const dist = haversineMeters(center, { lat, lng });
          if (dist > RADIUS_METERS) continue;

          const { category, label } = classifyOsmTags(tags);
          const displayName =
            tags.name ||
            tags['name:en'] ||
            tags.brand ||
            tags.operator ||
            label;

          parsed.push({
            id: uid,
            osmType: el.type,
            osmId: el.id,
            name: displayName,
            address: buildAddressFromTags(tags),
            location: { lat, lng },
            category,
            categoryLabel: label,
            distanceMeters: dist,
            tags,
          });
        }

        parsed.sort((a, b) => a.distanceMeters - b.distanceMeters);
        poiCacheRef.current[cacheKey] = parsed;
        setAllPlaces(parsed);
      } catch (err) {
        setPlacesError(
          err instanceof Error
            ? `Could not fetch OpenStreetMap POIs right now (${err.message}). Map tiles still work normally.`
            : 'Unable to fetch nearby OpenStreetMap places right now.'
        );
      } finally {
        setPlacesLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadNearbyOsmPlaces(activeCenter);
  }, [activeCenter, loadNearbyOsmPlaces]);

  // 4. Render filtered POIs as interactive Leaflet markers
  useEffect(() => {
    const poiLayer = poiLayerRef.current;
    if (!poiLayer) return;

    poiLayer.clearLayers();

    filteredPlaces.slice(0, 220).forEach((place) => {
      const info = getCategoryInfo(place.category);
      const isSelected = selectedPlaceId === place.id;

      const marker = L.circleMarker([place.location.lat, place.location.lng], {
        radius: isSelected ? 9 : 6.5,
        color: isSelected ? '#FACC15' : '#FFFFFF',
        weight: isSelected ? 3 : 2,
        fillColor: info.color,
        fillOpacity: 0.95,
      });

      const phone = place.tags.phone || place.tags['contact:phone'];
      const hours = place.tags.opening_hours;

      const popupHtml = `
        <div style="font-family:inherit;min-width:210px;max-width:260px;">
          <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:${info.color};letter-spacing:0.04em;">
            ${escapeHtml(place.categoryLabel)}
          </div>
          <div style="font-size:13px;font-weight:800;color:#1E1338;margin-top:2px;">
            ${escapeHtml(place.name)}
          </div>
          <div style="font-size:11px;color:#4B5563;margin-top:3px;line-height:1.4;">
            ${escapeHtml(place.address)}
          </div>
          <div style="font-size:11px;font-weight:700;color:#4C1D95;margin-top:5px;">
            ${escapeHtml(formatDistance(place.distanceMeters))} away
          </div>
          ${
            hours
              ? `<div style="font-size:10px;color:#6B6488;margin-top:2px;">Hours: ${escapeHtml(
                  hours
                )}</div>`
              : ''
          }
          ${
            phone
              ? `<div style="font-size:10px;color:#6B6488;margin-top:2px;">Phone: ${escapeHtml(
                  phone
                )}</div>`
              : ''
          }
          <div style="margin-top:8px;display:flex;gap:6px;">
            <button
              type="button"
              data-route-place="${escapeHtml(place.id)}"
              style="flex:1;height:30px;border:none;border-radius:8px;background:#4C1D95;color:#FFFFFF;font-size:11px;font-weight:700;cursor:pointer;"
            >
              Get Directions
            </button>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => {
        setSelectedPlaceId(place.id);
      });
      marker.on('popupopen', (ev) => {
        const el = ev.popup.getElement();
        const btn = el?.querySelector(
          `[data-route-place="${CSS.escape(place.id)}"]`
        );
        if (btn) {
          btn.addEventListener('click', () => {
            routeHandlerRef.current({
              name: place.name,
              address: place.address,
              location: place.location,
            });
            marker.closePopup();
          });
        }
      });

      marker.addTo(poiLayer);
      if (isSelected) {
        marker.openPopup();
      }
    });
  }, [filteredPlaces, selectedPlaceId]);

  // 5. Optional On-Demand Detailed Streets, Lanes, Railways & Buildings Overlay (Overpass)
  const loadDetailedStreetAndBuildingOverlay = useCallback(async () => {
    const map = mapRef.current;
    const detailLayer = detailLayerRef.current;
    if (!map || !detailLayer) return;

    if (map.getZoom() < 15) {
      map.setZoom(16);
    }

    const bounds = map.getBounds();
    const s = bounds.getSouth();
    const w = bounds.getWest();
    const n = bounds.getNorth();
    const e = bounds.getEast();

    // Clamp overly wide viewport boxes so we obey Overpass public usage policies
    const center = map.getCenter();
    const clampedS = Math.max(s, center.lat - 0.015);
    const clampedN = Math.min(n, center.lat + 0.015);
    const clampedW = Math.max(w, center.lng - 0.015);
    const clampedE = Math.min(e, center.lng + 0.015);
    const bbox = `${clampedS.toFixed(5)},${clampedW.toFixed(5)},${clampedN.toFixed(
      5
    )},${clampedE.toFixed(5)}`;

    setVectorLoading(true);
    setStatusNotice(null);

    const query = `[out:json][timeout:25];
(
  way["highway"](${bbox});
  way["railway"](${bbox});
  way["building"](${bbox});
  way["waterway"](${bbox});
  way["natural"="water"](${bbox});
);
out geom 500;`;

    try {
      const data = await fetchOverpassJson(query);
      detailLayer.clearLayers();

      let roads = 0;
      let buildings = 0;
      let other = 0;

      for (const el of data.elements || []) {
        if (el.type !== 'way' || !Array.isArray(el.geometry) || el.geometry.length < 2) {
          continue;
        }
        const latlngs: [number, number][] = el.geometry.map(
          (pt: { lat: number; lon: number }) => [pt.lat, pt.lon]
        );
        const tags: Record<string, string> = el.tags || {};

        if (tags.building) {
          buildings += 1;
          const poly = L.polygon(latlngs, {
            color: '#7C3AED',
            weight: 1,
            fillColor: '#A78BFA',
            fillOpacity: 0.25,
          });
          poly.bindPopup(
            `<div style="font-family:inherit;font-size:12px;">
              <strong>${escapeHtml(tags.name || 'Mapped Building')}</strong><br/>
              <span style="color:#6B6488;font-size:11px;">OSM building=${escapeHtml(
                tags.building
              )} · way/${el.id}</span>
            </div>`
          );
          poly.addTo(detailLayer);
        } else if (tags.highway) {
          roads += 1;
          const hw = tags.highway;
          const isMajor = ['motorway', 'trunk', 'primary', 'secondary'].includes(hw);
          const isFootOrPath = ['footway', 'path', 'steps', 'pedestrian'].includes(hw);
          const color = isMajor
            ? '#DC2626'
            : isFootOrPath
            ? '#059669'
            : '#2563EB';
          const line = L.polyline(latlngs, {
            color,
            weight: isMajor ? 4 : isFootOrPath ? 2 : 3,
            opacity: 0.78,
            dashArray: isFootOrPath ? '4 4' : undefined,
          });
          const roadTitle = tags.name || tags.ref || `Unnamed ${hw.replace(/_/g, ' ')}`;
          const extra = [
            `highway=${hw}`,
            tags.bridge === 'yes' ? 'bridge=yes' : '',
            tags.surface ? `surface=${tags.surface}` : '',
            tags.lanes ? `lanes=${tags.lanes}` : '',
          ]
            .filter(Boolean)
            .join(' · ');
          line.bindPopup(
            `<div style="font-family:inherit;font-size:12px;">
              <strong>${escapeHtml(roadTitle)}</strong><br/>
              <span style="color:#6B6488;font-size:11px;">${escapeHtml(
                extra
              )} · way/${el.id}</span>
            </div>`
          );
          line.addTo(detailLayer);
        } else if (tags.railway || tags.waterway || tags.natural === 'water') {
          other += 1;
          const color = tags.railway ? '#374151' : '#0284C7';
          const feature = L.polyline(latlngs, {
            color,
            weight: 3,
            dashArray: tags.railway ? '6 4' : undefined,
          });
          feature.bindPopup(
            `<div style="font-family:inherit;font-size:12px;">
              <strong>${escapeHtml(
                tags.name ||
                  (tags.railway
                    ? `Railway (${tags.railway})`
                    : `Water feature (${tags.waterway || tags.natural})`)
              )}</strong><br/>
              <span style="color:#6B6488;font-size:11px;">OSM way/${el.id}</span>
            </div>`
          );
          feature.addTo(detailLayer);
        }
      }

      setVectorStats({ roads, buildings, other });
      if (roads === 0 && buildings === 0 && other === 0) {
        setStatusNotice(
          'No additional streets or buildings have been mapped in OpenStreetMap for this exact viewport area yet.'
        );
      }
    } catch (err) {
      setStatusNotice(
        err instanceof Error
          ? `Could not load street & building vector details (${err.message}).`
          : 'Could not load street & building vector details.'
      );
    } finally {
      setVectorLoading(false);
    }
  }, []);

  const toggleDetailedVectorOverlay = useCallback(() => {
    const detailLayer = detailLayerRef.current;
    if (showDetailedVectorOverlay) {
      detailLayer?.clearLayers();
      setShowDetailedVectorOverlay(false);
      setVectorStats(null);
    } else {
      setShowDetailedVectorOverlay(true);
      void loadDetailedStreetAndBuildingOverlay();
    }
  }, [showDetailedVectorOverlay, loadDetailedStreetAndBuildingOverlay]);

  // 6. Optional GPS Handling (Never blocks initial Parvathipuram load)
  const handleMyCurrentLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatusNotice(
        'Browser GPS is unavailable on this device. Continuing to display Parvathipuram, Andhra Pradesh.'
      );
      return;
    }

    setGpsLoading(true);
    setStatusNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next: LatLng = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setActiveCenter(next);
        setUsingGps(true);
        setGpsLoading(false);
        setStatusNotice(
          `Showing your GPS location (${next.lat.toFixed(4)}, ${next.lng.toFixed(
            4
          )}) with a 15 km radius.`
        );
        mapRef.current?.setView([next.lat, next.lng], DEFAULT_ZOOM);
      },
      (err) => {
        setGpsLoading(false);
        setStatusNotice(
          err.code === err.PERMISSION_DENIED
            ? 'GPS permission denied. Keeping Parvathipuram, Andhra Pradesh displayed.'
            : 'Unable to acquire GPS signal right now. Keeping Parvathipuram displayed.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }, []);

  const handleResetToParvathipuram = useCallback(() => {
    setActiveCenter(PARVATHIPURAM_CENTER);
    setUsingGps(false);
    setStatusNotice('Centered back on Parvathipuram, Andhra Pradesh.');
    mapRef.current?.setView(
      [PARVATHIPURAM_CENTER.lat, PARVATHIPURAM_CENTER.lng],
      DEFAULT_ZOOM
    );
  }, []);

  // 7. Street & Location Search (Instant local OSM POIs + Nominatim)
  const runSearch = useCallback(
    async (rawQuery: string, includeNominatim: boolean) => {
      const q = rawQuery.trim();
      if (q.length < 2) {
        setSearchHits([]);
        setSearchMessage(null);
        return;
      }

      const lower = q.toLowerCase();
      const localHits: SearchHit[] = allPlaces
        .filter(
          (p) =>
            p.name.toLowerCase().includes(lower) ||
            p.address.toLowerCase().includes(lower) ||
            p.categoryLabel.toLowerCase().includes(lower)
        )
        .slice(0, 6)
        .map((p) => ({
          id: `local-${p.id}`,
          name: p.name,
          subtitle: p.address,
          location: p.location,
          distanceMeters: p.distanceMeters,
          source: 'poi',
          categoryLabel: p.categoryLabel,
          zoomHint: 17,
        }));

      if (!includeNominatim) {
        setSearchHits(localHits);
        return;
      }

      setSearchLoading(true);
      setSearchMessage(null);

      try {
        const latDelta = 0.145;
        const lngDelta = 0.155;
        const viewbox = [
          (activeCenter.lng - lngDelta).toFixed(4),
          (activeCenter.lat + latDelta).toFixed(4),
          (activeCenter.lng + lngDelta).toFixed(4),
          (activeCenter.lat - latDelta).toFixed(4),
        ].join(',');

        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&bounded=1&viewbox=${viewbox}&limit=10&q=${encodeURIComponent(
          q
        )}`;

        const resp = await fetch(url, {
          headers: { Accept: 'application/json' },
        });
        if (!resp.ok) {
          throw new Error(`Nominatim returned HTTP ${resp.status}`);
        }
        const results = (await resp.json()) as Array<{
          place_id: number;
          lat: string;
          lon: string;
          display_name: string;
          name?: string;
          type?: string;
          class?: string;
        }>;

        const remoteHits: SearchHit[] = results
          .map((item): SearchHit | null => {
            const loc = { lat: parseFloat(item.lat), lng: parseFloat(item.lon) };
            if (!Number.isFinite(loc.lat) || !Number.isFinite(loc.lng)) return null;
            const dist = haversineMeters(activeCenter, loc);
            if (dist > RADIUS_METERS) return null;
            const label = (item.type || item.class || 'Location')
              .replace(/_/g, ' ')
              .replace(/\b\w/g, (m) => m.toUpperCase());
            return {
              id: `nom-${item.place_id}`,
              name: item.name || item.display_name.split(',')[0],
              subtitle: item.display_name,
              location: loc,
              distanceMeters: dist,
              source: 'nominatim',
              categoryLabel: label,
              zoomHint: item.class === 'highway' ? 18 : 17,
            };
          })
          .filter((x): x is SearchHit => x !== null);

        const combined = [...localHits];
        for (const rh of remoteHits) {
          if (
            !combined.some(
              (lh) =>
                Math.abs(lh.location.lat - rh.location.lat) < 0.0002 &&
                Math.abs(lh.location.lng - rh.location.lng) < 0.0002
            )
          ) {
            combined.push(rh);
          }
        }
        combined.sort((a, b) => a.distanceMeters - b.distanceMeters);
        setSearchHits(combined);
        if (combined.length === 0) {
          setSearchMessage(
            `No mapped streets or places matching "${q}" were found within 15 km in OpenStreetMap yet.`
          );
        }
      } catch {
        setSearchHits(localHits);
        if (localHits.length === 0) {
          setSearchMessage(
            'Street search service is temporarily busy. Showing local cached OpenStreetMap matches only.'
          );
        }
      } finally {
        setSearchLoading(false);
      }
    },
    [allPlaces, activeCenter]
  );

  // Instant local filtering as user types; Nominatim only on explicit search or polite 600ms pause
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchHits([]);
      setSearchMessage(null);
      return;
    }
    void runSearch(trimmed, false);
    const timer = window.setTimeout(() => {
      if (trimmed.length >= 3) {
        void runSearch(trimmed, true);
      }
    }, 650);
    return () => window.clearTimeout(timer);
  }, [searchQuery, runSearch]);

  const handleSelectSearchHit = useCallback((hit: SearchHit) => {
    setShowDropdown(false);
    setSearchQuery(hit.name);
    const map = mapRef.current;
    if (!map) return;

    map.setView([hit.location.lat, hit.location.lng], hit.zoomHint);
    const popup = L.popup()
      .setLatLng([hit.location.lat, hit.location.lng])
      .setContent(
        `<div style="font-family:inherit;min-width:200px;">
          <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:#6D28D9;">${escapeHtml(
            hit.categoryLabel
          )}</div>
          <div style="font-size:13px;font-weight:800;color:#1E1338;margin-top:2px;">${escapeHtml(
            hit.name
          )}</div>
          <div style="font-size:11px;color:#4B5563;margin-top:3px;">${escapeHtml(
            hit.subtitle
          )}</div>
          <div style="font-size:11px;font-weight:700;color:#4C1D95;margin-top:4px;">${escapeHtml(
            formatDistance(hit.distanceMeters)
          )} away</div>
          <button
            type="button"
            data-route-hit="1"
            style="margin-top:8px;width:100%;height:30px;border:none;border-radius:8px;background:#4C1D95;color:#FFFFFF;font-size:11px;font-weight:700;cursor:pointer;"
          >
            Get Directions
          </button>
        </div>`
      )
      .openOn(map);

    const el = popup.getElement();
    const btn = el?.querySelector('[data-route-hit="1"]');
    if (btn) {
      btn.addEventListener('click', () => {
        routeHandlerRef.current({
          name: hit.name,
          address: hit.subtitle,
          location: hit.location,
        });
        map.closePopup(popup);
      });
    }
  }, []);

  // 8. Free OSRM Road Routing
  const computeOsrmRoute = useCallback(
    async (
      target: { name: string; address: string; location: LatLng },
      profile: TravelProfile
    ) => {
      const map = mapRef.current;
      const routeLayer = routeLayerRef.current;
      if (!map || !routeLayer) return;

      routeLayer.clearLayers();
      setRouteLoading(true);
      setRouteError(null);
      setRouteSummary(null);

      try {
        const osrmProfile =
          profile === 'driving' ? 'driving' : profile === 'bike' ? 'bike' : 'foot';
        const url = `https://router.project-osrm.org/route/v1/${osrmProfile}/${activeCenter.lng},${activeCenter.lat};${target.location.lng},${target.location.lat}?overview=full&geometries=geojson&steps=true`;

        const resp = await fetch(url);
        if (!resp.ok) {
          throw new Error(`OSRM routing returned HTTP ${resp.status}`);
        }
        const json = (await resp.json()) as {
          code?: string;
          routes?: Array<{
            distance: number;
            duration: number;
            geometry: { coordinates: [number, number][] };
            legs?: Array<{
              steps?: Array<{
                distance: number;
                duration: number;
                name?: string;
                maneuver?: { type?: string; modifier?: string };
              }>;
            }>;
          }>;
        };

        const route = json.routes?.[0];
        if (!route || !route.geometry?.coordinates?.length) {
          setRouteError(
            'No mapped road route was found between these points on OSRM.'
          );
          return;
        }

        const latlngs: [number, number][] = route.geometry.coordinates.map(
          ([lng, lat]) => [lat, lng]
        );

        const polyline = L.polyline(latlngs, {
          color: '#4C1D95',
          weight: 5.5,
          opacity: 0.9,
        }).addTo(routeLayer);

        const destPin = L.circleMarker(
          [target.location.lat, target.location.lng],
          {
            radius: 9,
            color: '#FFFFFF',
            weight: 3,
            fillColor: '#16A34A',
            fillOpacity: 1,
          }
        )
          .bindPopup(
            `<div style="font-family:inherit;font-size:12px;">
              <strong>${escapeHtml(target.name)}</strong><br/>
              <span style="color:#6B6488;font-size:11px;">${escapeHtml(
                target.address
              )}</span>
            </div>`
          )
          .addTo(routeLayer);
        destPin.openPopup();

        map.fitBounds(polyline.getBounds(), { padding: [48, 48] });

        const steps: RouteStep[] = (route.legs || []).flatMap((leg) =>
          (leg.steps || []).map((st) => ({
            instruction: buildOsrmInstruction(st),
            distanceMeters: st.distance || 0,
            durationSeconds: st.duration || 0,
          }))
        );

        setRouteSummary({
          destinationName: target.name,
          destinationAddress: target.address,
          distanceMeters: route.distance || 0,
          durationSeconds: route.duration || 0,
          profile,
          steps,
        });
      } catch (err) {
        setRouteError(
          err instanceof Error
            ? `Could not calculate route via free OSRM service (${err.message}).`
            : 'Could not calculate route via OSRM right now.'
        );
      } finally {
        setRouteLoading(false);
      }
    },
    [activeCenter]
  );

  const handleStartRoute = useCallback(
    (target: { name: string; address: string; location: LatLng }) => {
      setRouteTarget(target);
      void computeOsrmRoute(target, travelProfile);
    },
    [computeOsrmRoute, travelProfile]
  );

  useEffect(() => {
    routeHandlerRef.current = handleStartRoute;
  }, [handleStartRoute]);

  useEffect(() => {
    if (!routeTarget) return;
    void computeOsrmRoute(routeTarget, travelProfile);
  }, [travelProfile, activeCenter]); // eslint-disable-line react-hooks/exhaustive-deps

  // Handle Active Delivery Queue address routing via Nominatim + OSRM
  useEffect(() => {
    if (!externalDestinationAddress) return;
    let cancelled = false;

    const resolveDeliveryStop = async () => {
      setRouteLoading(true);
      setRouteError(null);
      try {
        const q = externalDestinationAddress.toLowerCase().includes('parvathipuram')
          ? externalDestinationAddress
          : `${externalDestinationAddress}, Parvathipuram, Andhra Pradesh, India`;

        const resp = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(
            q
          )}`,
          { headers: { Accept: 'application/json' } }
        );
        if (!resp.ok) throw new Error(`Geocoding returned HTTP ${resp.status}`);
        const data = (await resp.json()) as Array<{
          lat: string;
          lon: string;
          display_name: string;
        }>;
        if (cancelled) return;

        if (!data.length) {
          setRouteLoading(false);
          setRouteError(
            `Could not find "${externalDestinationAddress}" on OpenStreetMap. It may not be mapped yet.`
          );
          return;
        }

        const loc = {
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon),
        };
        const target = {
          name: externalDestinationLabel || externalDestinationAddress,
          address: data[0].display_name || externalDestinationAddress,
          location: loc,
        };
        setRouteTarget(target);
        await computeOsrmRoute(target, travelProfile);
      } catch (err) {
        if (!cancelled) {
          setRouteLoading(false);
          setRouteError(
            err instanceof Error
              ? err.message
              : 'Failed to locate delivery address on OpenStreetMap.'
          );
        }
      }
    };

    void resolveDeliveryStop();
    return () => {
      cancelled = true;
    };
  }, [externalDestinationAddress, externalDestinationLabel]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleClearRoute = useCallback(() => {
    routeLayerRef.current?.clearLayers();
    setRouteTarget(null);
    setRouteSummary(null);
    setRouteError(null);
    onClearExternalDestination?.();
  }, [onClearExternalDestination]);

  return (
    <div className="flex flex-col gap-4">
      {/* Top Search, GPS & Street Exploration Controls */}
      <div className="bg-white border border-[#EDE9FE] rounded-[28px] p-4 sm:p-5 shadow-[0_10px_28px_rgba(76,29,149,0.08)] flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          {/* Street & Place Search */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setShowDropdown(true);
              void runSearch(searchQuery, true);
            }}
            className="relative flex-1"
          >
            <div className="flex items-center gap-2 bg-[#F8F5FF] border border-[#DDD6FE] focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-[#6D28D9]/15 rounded-2xl px-3.5 h-11 transition-all">
              <Search className="w-4 h-4 text-[#6D28D9] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowDropdown(true);
                }}
                onFocus={() => setShowDropdown(true)}
                placeholder="Search streets, colonies, villages or places within 15 km..."
                aria-label="Search OpenStreetMap streets and places"
                className="w-full bg-transparent text-sm font-medium text-[#1E1338] placeholder:text-[#8E85A8] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchHits([]);
                    setSearchMessage(null);
                    setShowDropdown(false);
                  }}
                  aria-label="Clear search"
                  className="text-[#6B6488] hover:text-[#1E1338] p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="submit"
                disabled={searchLoading}
                className="h-8 px-3.5 rounded-xl bg-[#4C1D95] hover:bg-[#3B0764] disabled:opacity-60 text-white text-xs font-extrabold shrink-0 inline-flex items-center gap-1.5"
              >
                {searchLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  'Search'
                )}
              </button>
            </div>

            {showDropdown && (searchHits.length > 0 || searchMessage) && (
              <div className="absolute z-[1000] left-0 right-0 mt-1.5 bg-white border border-[#DDD6FE] rounded-2xl shadow-xl overflow-hidden max-h-64 overflow-y-auto">
                {searchHits.map((hit) => (
                  <button
                    key={hit.id}
                    type="button"
                    onClick={() => handleSelectSearchHit(hit)}
                    className="w-full text-left px-4 py-2.5 hover:bg-[#F8F5FF] border-b last:border-b-0 border-[#F3EEFF] flex items-start gap-2.5"
                  >
                    <MapPin className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#1E1338] truncate">
                        {hit.name}{' '}
                        <span className="text-[10px] font-semibold text-[#6D28D9]">
                          · {hit.categoryLabel}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#6B6488] truncate">
                        {hit.subtitle}
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-[#4C1D95] shrink-0 tabular-nums">
                      {formatDistance(hit.distanceMeters)}
                    </span>
                  </button>
                ))}
                {searchMessage && (
                  <div className="px-4 py-3 text-xs font-medium text-[#6B6488]">
                    {searchMessage}
                  </div>
                )}
              </div>
            )}
          </form>

          {/* GPS & Detailed Overlay Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleMyCurrentLocation}
              disabled={gpsLoading}
              className="h-11 px-4 rounded-2xl bg-[#FACC15] hover:bg-[#f5c200] text-[#2E1065] text-xs font-extrabold inline-flex items-center gap-2 shadow-sm shrink-0"
            >
              {gpsLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LocateFixed className="w-4 h-4" />
              )}
              <span>My Current Location</span>
            </button>

            {usingGps && (
              <button
                type="button"
                onClick={handleResetToParvathipuram}
                className="h-11 px-3.5 rounded-2xl bg-[#F8F5FF] hover:bg-[#EDE9FE] border border-[#DDD6FE] text-[#4C1D95] text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Parvathipuram</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleDetailedVectorOverlay}
              disabled={vectorLoading}
              className={`h-11 px-3.5 rounded-2xl border text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors shrink-0 ${
                showDetailedVectorOverlay
                  ? 'bg-[#4C1D95] text-white border-[#4C1D95]'
                  : 'bg-[#F8F5FF] hover:bg-[#EDE9FE] text-[#4C1D95] border-[#DDD6FE]'
              }`}
            >
              {vectorLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Layers className="w-3.5 h-3.5" />
              )}
              <span>
                {showDetailedVectorOverlay
                  ? 'Hide Street & Building Vectors'
                  : 'Inspect Streets & Buildings'}
              </span>
            </button>
          </div>
        </div>

        {/* Zoom Quick Presets + Active Vector Summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold text-[#6B6488] mr-1 tabular-nums">
              Zoom {currentZoom}/19:
            </span>
            <button
              type="button"
              onClick={() => mapRef.current?.zoomOut()}
              aria-label="Zoom out"
              className="h-7 w-7 rounded-lg bg-[#F8F5FF] hover:bg-[#EDE9FE] border border-[#EDE9FE] text-[#4C1D95] inline-flex items-center justify-center"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => mapRef.current?.zoomIn()}
              aria-label="Zoom in"
              className="h-7 w-7 rounded-lg bg-[#F8F5FF] hover:bg-[#EDE9FE] border border-[#EDE9FE] text-[#4C1D95] inline-flex items-center justify-center"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {[
              { z: 12, label: '15 km Area' },
              { z: 14, label: 'Town (14)' },
              { z: 17, label: 'Streets (17)' },
              { z: 19, label: 'Detail (19)' },
            ].map((preset) => (
              <button
                key={preset.z}
                type="button"
                onClick={() => mapRef.current?.setZoom(preset.z)}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border transition-colors ${
                  currentZoom === preset.z
                    ? 'bg-[#4C1D95] text-white border-[#4C1D95]'
                    : 'bg-[#F8F5FF] text-[#4C1D95] border-[#EDE9FE] hover:bg-[#EDE9FE]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {showDetailedVectorOverlay && (
            <div className="flex items-center gap-2">
              {vectorStats && (
                <span className="text-[11px] font-bold text-[#4C1D95] bg-[#F8F5FF] border border-[#DDD6FE] px-2.5 py-1 rounded-lg tabular-nums">
                  In view: {vectorStats.roads} roads/lanes ·{' '}
                  {vectorStats.buildings} buildings · {vectorStats.other} rail/water
                </span>
              )}
              <button
                type="button"
                onClick={() => void loadDetailedStreetAndBuildingOverlay()}
                disabled={vectorLoading}
                className="h-7 px-2.5 rounded-lg bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#4C1D95] text-[11px] font-extrabold inline-flex items-center gap-1"
              >
                <RefreshCw
                  className={`w-3 h-3 ${vectorLoading ? 'animate-spin' : ''}`}
                />
                <span>Refresh View</span>
              </button>
            </div>
          )}
        </div>

        {/* All OpenStreetMap Place Categories Within 15 KM */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {CATEGORY_META.map((cat) => {
            const active = selectedCategory === cat.key;
            const count =
              cat.key === 'all'
                ? allPlaces.length
                : allPlaces.filter((p) => p.category === cat.key).length;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.key);
                  setSelectedPlaceId(null);
                }}
                className={`h-9 px-3 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 border transition-all ${
                  active
                    ? 'bg-[#4C1D95] text-white border-[#4C1D95] shadow-sm'
                    : 'bg-[#F8F5FF] text-[#4C1D95] border-[#EDE9FE] hover:bg-[#EDE9FE]'
                }`}
              >
                {getCategoryIcon(cat.key)}
                <span>{cat.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-md tabular-nums ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-[#EDE9FE] text-[#4C1D95]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Non-blocking Status / Tile / Overpass Notices */}
        {(statusNotice || tileWarning || placesError) && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#F8F5FF] border border-[#EDE9FE] text-xs font-medium text-[#4C1D95]">
            <div className="flex items-center gap-2">
              {tileWarning || placesError ? (
                <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
              ) : (
                <Info className="w-4 h-4 text-[#6D28D9] shrink-0" />
              )}
              <span>{tileWarning || placesError || statusNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setStatusNotice(null);
                setTileWarning(null);
                setPlacesError(null);
              }}
              className="text-[11px] font-bold text-[#6B6488] hover:text-[#1E1338]"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Main Split: Genuine OpenStreetMap + Side Results / Free OSRM Route Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-8 bg-white border border-[#EDE9FE] rounded-[28px] overflow-hidden shadow-[0_10px_28px_rgba(76,29,149,0.08)]">
          <div
            ref={mapContainerRef}
            className="w-full h-[460px] sm:h-[540px] lg:h-[620px] z-0"
          />
          <div className="px-4 py-2.5 bg-[#F8F5FF] border-t border-[#EDE9FE] flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#6B6488]">
            <span className="tabular-nums">
              {usingGps ? 'Live GPS' : 'Parvathipuram, AP'} (
              {activeCenter.lat.toFixed(4)}, {activeCenter.lng.toFixed(4)}) · 15 km radius
            </span>
            <span>
              Real OpenStreetMap data · Unmapped minor lanes appear once added by OSM contributors
            </span>
          </div>
        </div>

        {/* Side Panel: Free OSRM Route & Nearby OpenStreetMap Places */}
        <div className="xl:col-span-4 flex flex-col gap-4">
          {(routeTarget || routeLoading || routeSummary || routeError) && (
            <div className="bg-white border border-[#EDE9FE] rounded-[28px] p-4 sm:p-5 shadow-[0_10px_28px_rgba(76,29,149,0.08)]">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#6D28D9] uppercase tracking-wide">
                    <RouteIcon className="w-3.5 h-3.5" />
                    <span>Free OSRM Navigation</span>
                  </div>
                  {routeTarget && (
                    <h3 className="text-sm font-extrabold text-[#1E1338] mt-1 truncate">
                      {routeTarget.name}
                    </h3>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleClearRoute}
                  className="text-xs font-bold text-[#6B6488] hover:text-[#1E1338] px-2 py-1 rounded-lg hover:bg-[#F8F5FF]"
                >
                  Clear
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5 mb-3">
                {(
                  [
                    { id: 'driving', label: 'Drive', icon: Car },
                    { id: 'bike', label: 'Bike', icon: Compass },
                    { id: 'foot', label: 'Walk', icon: Footprints },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTravelProfile(id)}
                    className={`h-8 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 border transition-colors ${
                      travelProfile === id
                        ? 'bg-[#4C1D95] text-white border-[#4C1D95]'
                        : 'bg-[#F8F5FF] text-[#4C1D95] border-[#EDE9FE] hover:bg-[#EDE9FE]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {routeLoading && (
                <div className="py-5 flex items-center justify-center gap-2 text-xs font-bold text-[#4C1D95]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Calculating free OSRM route...</span>
                </div>
              )}

              {routeError && (
                <div className="p-3 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#B91C1C]">
                  {routeError}
                </div>
              )}

              {routeSummary && !routeLoading && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-3 rounded-2xl bg-[#F8F5FF] border border-[#EDE9FE]">
                      <div className="text-[11px] font-semibold text-[#6B6488]">
                        Distance
                      </div>
                      <div className="text-base font-extrabold text-[#1E1338] tabular-nums">
                        {formatDistance(routeSummary.distanceMeters)}
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#FEF9C3] border border-[#FDE047]">
                      <div className="text-[11px] font-semibold text-[#854D0E]">
                        Est. Time
                      </div>
                      <div className="text-base font-extrabold text-[#713F12] tabular-nums">
                        {formatDuration(routeSummary.durationSeconds)}
                      </div>
                    </div>
                  </div>

                  {routeSummary.steps.length > 0 && (
                    <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                      <div className="text-[11px] font-extrabold uppercase tracking-wide text-[#6B6488]">
                        Route Steps ({routeSummary.steps.length})
                      </div>
                      {routeSummary.steps.map((st, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 rounded-xl bg-[#F8F5FF] border border-[#EDE9FE] text-xs"
                        >
                          <div className="font-semibold text-[#1E1338]">
                            {idx + 1}. {st.instruction}
                          </div>
                          <div className="text-[11px] text-[#6B6488] mt-0.5 tabular-nums">
                            {formatDistance(st.distanceMeters)} ·{' '}
                            {formatDuration(st.durationSeconds)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="bg-white border border-[#EDE9FE] rounded-[28px] p-4 sm:p-5 shadow-[0_10px_28px_rgba(76,29,149,0.08)]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm font-extrabold text-[#1E1338]">
                  Mapped Places Within 15 km ({filteredPlaces.length})
                </h2>
                <p className="text-[11px] font-medium text-[#6B6488]">
                  Live OpenStreetMap data via Overpass API
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadNearbyOsmPlaces(activeCenter, true)}
                disabled={placesLoading}
                className="w-8 h-8 rounded-xl bg-[#F8F5FF] hover:bg-[#EDE9FE] text-[#4C1D95] flex items-center justify-center"
                title="Refresh OpenStreetMap places"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${placesLoading ? 'animate-spin' : ''}`}
                />
              </button>
            </div>

            {placesLoading ? (
              <div className="py-8 flex flex-col items-center justify-center gap-2 text-xs font-bold text-[#4C1D95]">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Loading mapped places around Parvathipuram...</span>
              </div>
            ) : filteredPlaces.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#6B6488] leading-relaxed">
                No locations in this category are currently mapped in OpenStreetMap within 15 km.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {filteredPlaces.slice(0, 80).map((place) => {
                  const isSelected = selectedPlaceId === place.id;
                  return (
                    <div
                      key={place.id}
                      onClick={() => {
                        setSelectedPlaceId(place.id);
                        mapRef.current?.setView(
                          [place.location.lat, place.location.lng],
                          17
                        );
                      }}
                      className={`p-3 rounded-2xl border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[#2E1065] text-white border-[#2E1065]'
                          : 'bg-[#F8F5FF] text-[#1E1338] border-[#EDE9FE] hover:border-[#C4B5FD]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-[10px] font-bold uppercase tracking-wide ${
                              isSelected ? 'text-[#FACC15]' : 'text-[#6D28D9]'
                            }`}
                          >
                            {place.categoryLabel}
                          </div>
                          <div className="text-xs font-extrabold truncate mt-0.5">
                            {place.name}
                          </div>
                          <div
                            className={`text-[11px] line-clamp-1 mt-0.5 ${
                              isSelected ? 'text-[#DDD6FE]' : 'text-[#6B6488]'
                            }`}
                          >
                            {place.address}
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-extrabold shrink-0 tabular-nums ${
                            isSelected ? 'text-[#FACC15]' : 'text-[#4C1D95]'
                          }`}
                        >
                          {formatDistance(place.distanceMeters)}
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPlaceId(place.id);
                            handleStartRoute({
                              name: place.name,
                              address: place.address,
                              location: place.location,
                            });
                          }}
                          className={`h-7 px-3 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 ${
                            isSelected
                              ? 'bg-[#FACC15] text-[#2E1065]'
                              : 'bg-[#4C1D95] hover:bg-[#3B0764] text-white'
                          }`}
                        >
                          <Navigation className="w-3 h-3" />
                          <span>Route</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
