import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import { addBaseLayers, searchPlaces } from '../lib/mapLayers';
import {
  Navigation,
  MapPin,
  RotateCcw,
  RotateCw,
  Trash2,
  Maximize2,
  Minimize2,
  Crosshair,
  Sparkles,
  HelpCircle,
  Search,
  Loader2
} from 'lucide-react';

// Ilocos Norte Geographic Bounding Constraints
const ILOCOS_NORTE_CENTER = [18.1960, 120.5927]; // Laoag City, Ilocos Norte
const ILOCOS_NORTE_BOUNDS = [
  [17.70, 120.25], // South-West
  [18.70, 121.10]  // North-East
];

function calculateGeometricCentroid(points) {
  if (!points || points.length === 0) return { lat: 18.1960, lng: 120.5927 };
  let sumLat = 0;
  let sumLng = 0;
  points.forEach(([lat, lng]) => {
    sumLat += lat;
    sumLng += lng;
  });
  return {
    lat: Math.round((sumLat / points.length) * 100000) / 100000,
    lng: Math.round((sumLng / points.length) * 100000) / 100000
  };
}

function calculateMaxRadiusFromCenter(points, center) {
  if (!points || points.length === 0) return 100;
  const R = 6371000;
  let maxDist = 0;
  points.forEach(([lat, lng]) => {
    const dLat = (lat - center.lat) * (Math.PI / 180);
    const dLng = (lng - center.lng) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(center.lat * (Math.PI / 180)) *
        Math.cos(lat * (Math.PI / 180)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const d = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    if (d > maxDist) maxDist = d;
  });
  return Math.max(30, Math.ceil(maxDist));
}

// Generate Shape Footprint Templates centered on given coordinate
function generateLShapeAround(centerLat, centerLng, spanM = 120) {
  const R = 6371000;
  const rad = spanM / 2;
  const cosLat = Math.cos(centerLat * (Math.PI / 180));
  
  const offsets = [
    [-rad, -rad],
    [+rad, -rad],
    [+rad, 0],
    [0, 0],
    [0, +rad],
    [-rad, +rad]
  ];

  return offsets.map(([dy, dx]) => {
    const lat = centerLat + (dy / R) * (180 / Math.PI);
    const lng = centerLng + (dx / (R * cosLat)) * (180 / Math.PI);
    return [Math.round(lat * 100000) / 100000, Math.round(lng * 100000) / 100000];
  });
}

function generateUShapeAround(centerLat, centerLng, spanM = 120) {
  const R = 6371000;
  const rad = spanM / 2;
  const cosLat = Math.cos(centerLat * (Math.PI / 180));
  
  const offsets = [
    [-rad, -rad],
    [+rad, -rad],
    [+rad, +rad],
    [+rad * 0.4, +rad],
    [+rad * 0.4, -rad * 0.2],
    [-rad * 0.4, -rad * 0.2],
    [-rad * 0.4, +rad],
    [-rad, +rad]
  ];

  return offsets.map(([dy, dx]) => {
    const lat = centerLat + (dy / R) * (180 / Math.PI);
    const lng = centerLng + (dx / (R * cosLat)) * (180 / Math.PI);
    return [Math.round(lat * 100000) / 100000, Math.round(lng * 100000) / 100000];
  });
}

function generateBoxAround(centerLat, centerLng, spanM = 100) {
  const R = 6371000;
  const rad = spanM / 2;
  const cosLat = Math.cos(centerLat * (Math.PI / 180));
  const offsets = [
    [-rad, -rad],
    [+rad, -rad],
    [+rad, +rad],
    [-rad, +rad]
  ];
  return offsets.map(([dy, dx]) => {
    const lat = centerLat + (dy / R) * (180 / Math.PI);
    const lng = centerLng + (dx / (R * cosLat)) * (180 / Math.PI);
    return [Math.round(lat * 100000) / 100000, Math.round(lng * 100000) / 100000];
  });
}

function generateHexagonAround(centerLat, centerLng, radiusM = 100) {
  const points = [];
  const R = 6371000;
  for (let i = 0; i < 6; i++) {
    const angle = (i * 2 * Math.PI) / 6;
    const dLat = (radiusM * Math.cos(angle)) / R;
    const dLng = (radiusM * Math.sin(angle)) / (R * Math.cos(centerLat * (Math.PI / 180)));
    const lat = centerLat + dLat * (180 / Math.PI);
    const lng = centerLng + dLng * (180 / Math.PI);
    points.push([Math.round(lat * 100000) / 100000, Math.round(lng * 100000) / 100000]);
  }
  return points;
}

function normalizePolygon(poly) {
  if (!poly) return [];
  let raw = poly;
  while (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw);
    } catch (e) {
      break;
    }
  }

  if (raw && raw.type === 'Polygon' && Array.isArray(raw.coordinates) && raw.coordinates[0]) {
    return raw.coordinates[0].map(c => [parseFloat(c[1]), parseFloat(c[0])]).filter(c => !isNaN(c[0]) && !isNaN(c[1]));
  }

  if (!Array.isArray(raw)) return [];

  return raw.map(p => {
    if (Array.isArray(p) && p.length >= 2) return [parseFloat(p[0]), parseFloat(p[1])];
    if (typeof p === 'object' && p !== null) {
      const lat = parseFloat(p.lat !== undefined ? p.lat : p.latitude);
      const lng = parseFloat(p.lng !== undefined ? p.lng : p.lon !== undefined ? p.lon : p.longitude);
      if (!isNaN(lat) && !isNaN(lng)) return [lat, lng];
    }
    return null;
  }).filter(Boolean);
}

export default function GeofenceMapPicker({
  polygon,
  polygonCoordinates,
  centerLat,
  centerLng,
  radiusMeters,
  onChangePolygon,
  onPolygonChange
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const polygonLayerRef = useRef(null);
  const polylineLayerRef = useRef(null);
  const vertexMarkersGroupRef = useRef(null);
  const midpointMarkersGroupRef = useRef(null);
  const centroidMarkerRef = useRef(null);

  // Track if updates originated locally to prevent prop reflection loops
  const lastEmittedHashRef = useRef('');

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [dragMode, setDragMode] = useState('entire_shape'); // Default: moving center moves entire border together
  const [isCustomCenter, setIsCustomCenter] = useState(Boolean(centerLat !== undefined && centerLng !== undefined));

  // Local polygon state — strictly use incoming polygon coordinates if 3+ points exist
  const [vertices, setVertices] = useState(() => {
    const raw = polygonCoordinates !== undefined ? polygonCoordinates : polygon;
    const norm = normalizePolygon(raw);
    if (norm.length >= 3) {
      return norm;
    }
    const cLat = (centerLat !== undefined && !isNaN(parseFloat(centerLat))) ? parseFloat(centerLat) : ILOCOS_NORTE_CENTER[0];
    const cLng = (centerLng !== undefined && !isNaN(parseFloat(centerLng))) ? parseFloat(centerLng) : ILOCOS_NORTE_CENTER[1];
    return generateLShapeAround(cLat, cLng, radiusMeters || 120);
  });

  // Local center point state
  const [centerPoint, setCenterPoint] = useState(() => {
    if (centerLat !== undefined && centerLng !== undefined && !isNaN(parseFloat(centerLat)) && !isNaN(parseFloat(centerLng))) {
      return { lat: parseFloat(centerLat), lng: parseFloat(centerLng) };
    }
    const raw = polygonCoordinates !== undefined ? polygonCoordinates : polygon;
    const norm = normalizePolygon(raw);
    if (norm.length >= 3) {
      return calculateGeometricCentroid(norm);
    }
    return { lat: ILOCOS_NORTE_CENTER[0], lng: ILOCOS_NORTE_CENTER[1] };
  });

  // Keep internal center in sync if prop changes externally (e.g. initial edit load)
  useEffect(() => {
    if (centerLat !== undefined && centerLng !== undefined && !isNaN(parseFloat(centerLat)) && !isNaN(parseFloat(centerLng))) {
      const c = { lat: parseFloat(centerLat), lng: parseFloat(centerLng) };
      setCenterPoint(c);
      setIsCustomCenter(true);
    }
  }, [centerLat, centerLng]);

  // Sync external polygon prop updates
  useEffect(() => {
    const raw = polygonCoordinates !== undefined ? polygonCoordinates : polygon;
    const norm = normalizePolygon(raw);
    if (norm.length >= 3) {
      const hash = JSON.stringify(norm);
      if (lastEmittedHashRef.current !== hash) {
        setVertices(norm);
        lastEmittedHashRef.current = hash;
        if (polygonLayerRef.current) {
          polygonLayerRef.current.setLatLngs(norm);
        }
        if (mapInstanceRef.current) {
          try {
            const polyBounds = L.polygon(norm).getBounds();
            if (polyBounds.isValid()) {
              mapInstanceRef.current.fitBounds(polyBounds.pad(0.3));
            }
          } catch (e) {}
        }
      }
    }
  }, [JSON.stringify(polygonCoordinates !== undefined ? polygonCoordinates : polygon)]);

  // Emit changes to parent safely with hash recording (invokes both prop callback names)
  const emitChanges = useCallback((newVertices, newCenter) => {
    setVertices(newVertices);
    setCenterPoint(newCenter);
    lastEmittedHashRef.current = JSON.stringify(newVertices);

    const maxRadius = calculateMaxRadiusFromCenter(newVertices, newCenter);
    if (onChangePolygon) {
      onChangePolygon(newVertices, newCenter, maxRadius);
    }
    if (onPolygonChange) {
      onPolygonChange(newVertices, newCenter, maxRadius);
    }
  }, [onChangePolygon, onPolygonChange]);

  // Update vertices while preserving custom center point
  const updateVerticesOnly = useCallback((newVertices) => {
    setVertices(newVertices);
    lastEmittedHashRef.current = JSON.stringify(newVertices);

    let effectiveCenter = centerPoint;
    if (!isCustomCenter) {
      effectiveCenter = calculateGeometricCentroid(newVertices);
      setCenterPoint(effectiveCenter);
    }

    const maxRadius = calculateMaxRadiusFromCenter(newVertices, effectiveCenter);
    if (onChangePolygon) {
      onChangePolygon(newVertices, effectiveCenter, maxRadius);
    }
    if (onPolygonChange) {
      onPolygonChange(newVertices, effectiveCenter, maxRadius);
    }
  }, [centerPoint, isCustomCenter, onChangePolygon, onPolygonChange]);

  // Mutable refs for click handlers so map never re-attaches
  const onMapClickRef = useRef(null);
  onMapClickRef.current = (newPt) => {
    setVertices(prev => {
      const next = [...prev, newPt];
      updateVerticesOnly(next);
      return next;
    });
  };

  // 1. Initialize Leaflet Map ONCE on component mount
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const initialLat = centerPoint.lat || ILOCOS_NORTE_CENTER[0];
      const initialLng = centerPoint.lng || ILOCOS_NORTE_CENTER[1];

      const map = L.map(mapContainerRef.current, {
        center: [initialLat, initialLng],
        zoom: 16,
        minZoom: 10,
        maxZoom: 19,
        maxBounds: ILOCOS_NORTE_BOUNDS,
        maxBoundsViscosity: 0.8,
        attributionControl: true,
        tap: true,
        touchZoom: true
      });

      addBaseLayers(map, { defaultLayer: 'satellite' });

      polygonLayerRef.current = L.polygon([], {
        color: '#ffb800',
        fillColor: '#2d8a24',
        fillOpacity: 0.28,
        weight: 3,
        dashArray: '6, 6'
      }).addTo(map);

      polylineLayerRef.current = L.polyline([], {
        color: '#ffb800',
        weight: 2.5,
        dashArray: '4, 4'
      }).addTo(map);

      midpointMarkersGroupRef.current = L.layerGroup().addTo(map);
      vertexMarkersGroupRef.current = L.layerGroup().addTo(map);
      centroidMarkerRef.current = L.layerGroup().addTo(map);

      mapInstanceRef.current = map;

      // Click to add vertex (preserves map viewport completely)
      map.on('click', (e) => {
        const { lat, lng } = e.latlng;
        const newPt = [Math.round(lat * 100000) / 100000, Math.round(lng * 100000) / 100000];
        if (onMapClickRef.current) {
          onMapClickRef.current(newPt);
        }
      });

      if (vertices.length >= 3) {
        try {
          const polyBounds = L.polygon(vertices).getBounds();
          if (polyBounds.isValid()) {
            map.fitBounds(polyBounds.pad(0.3));
          }
        } catch (e) {}
      }
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []); // Strictly empty dependency array

  // 2. Invalidate Map Size without moving camera
  useEffect(() => {
    if (mapInstanceRef.current) {
      setTimeout(() => {
        mapInstanceRef.current.invalidateSize({ pan: false });
      }, 150);
    }
  }, [isFullscreen]);

  // 3. Render and Update Layers & Markers (Zero camera manipulation)
  useEffect(() => {
    if (!mapInstanceRef.current || !vertexMarkersGroupRef.current) return;

    vertexMarkersGroupRef.current.clearLayers();
    midpointMarkersGroupRef.current.clearLayers();
    centroidMarkerRef.current.clearLayers();

    const n = vertices.length;

    if (n >= 3) {
      polygonLayerRef.current.setLatLngs(vertices);
      polylineLayerRef.current.setLatLngs([]);

      // Dedicated Draggable Center Pin (Radiant Gold Star)
      const centroidIcon = L.divIcon({
        className: 'centroid-pin',
        html: `<div style="
          width: 36px; 
          height: 36px; 
          background: linear-gradient(135deg, #ffd040 0%, #ffb800 50%, #d99c00 100%); 
          border: 3px solid #ffffff; 
          border-radius: 50%; 
          box-shadow: 0 0 18px rgba(0, 0, 0, 0.35), inset 0 0 4px rgba(255, 255, 255, 0.6);
          cursor: grab;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #ffffff;
          font-weight: 900;
          font-size: 16px;
          user-select: none;
          touch-action: none;
          text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
        ">★</div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
      });

      const centerMarker = L.marker([centerPoint.lat, centerPoint.lng], {
        draggable: true,
        autoPan: false, // Prevents map viewport from jumping while dragging!
        icon: centroidIcon
      });

      centerMarker.bindPopup(`
        <div style="font-size: 12px; font-family: system-ui; min-width: 170px;">
          <b style="color: #8f6700; font-size: 13px;">⭐ Venue Center Pin</b><br/>
          <span style="font-family: monospace; font-size: 11px; color: #4b5563;">${centerPoint.lat.toFixed(5)}, ${centerPoint.lng.toFixed(5)}</span><br/>
          <div style="margin-top: 4px; color: #6b7280; font-size: 11px;">
            ${dragMode === 'center_only' 
              ? '✨ <b>Mode:</b> Moves <u>center point only</u> (stage/entrance).'
              : '📦 <b>Mode:</b> Moves <u>entire building footprint</u> with border.'}
          </div>
        </div>
      `);

      let dragStartCenter = null;
      let initialVerticesOnDrag = null;

      centerMarker.on('dragstart', (e) => {
        if (mapInstanceRef.current) mapInstanceRef.current.dragging.disable();
        dragStartCenter = e.target.getLatLng();
        initialVerticesOnDrag = [...vertices];
      });

      centerMarker.on('drag', (e) => {
        if (!dragStartCenter) return;
        const currentPos = e.target.getLatLng();

        if (dragMode === 'entire_shape' && initialVerticesOnDrag) {
          const dLat = currentPos.lat - dragStartCenter.lat;
          const dLng = currentPos.lng - dragStartCenter.lng;
          const shifted = initialVerticesOnDrag.map(([lat, lng]) => [
            Math.round((lat + dLat) * 100000) / 100000,
            Math.round((lng + dLng) * 100000) / 100000
          ]);

          if (polygonLayerRef.current) {
            polygonLayerRef.current.setLatLngs(shifted);
          }

          // Live update all corner pins with the moving center
          const cornerLayers = vertexMarkersGroupRef.current ? vertexMarkersGroupRef.current.getLayers() : [];
          shifted.forEach((coord, i) => {
            if (cornerLayers[i]) {
              cornerLayers[i].setLatLng(coord);
            }
          });

          // Live update all midpoint handles with the moving center
          const midLayers = midpointMarkersGroupRef.current ? midpointMarkersGroupRef.current.getLayers() : [];
          for (let i = 0; i < shifted.length; i++) {
            const j = (i + 1) % shifted.length;
            const mid = [(shifted[i][0] + shifted[j][0]) / 2, (shifted[i][1] + shifted[j][1]) / 2];
            if (midLayers[i]) {
              midLayers[i].setLatLng(mid);
            }
          }
        }
      });

      centerMarker.on('dragend', (e) => {
        if (mapInstanceRef.current) mapInstanceRef.current.dragging.enable();

        const newPos = e.target.getLatLng();
        const newCenter = {
          lat: Math.round(newPos.lat * 100000) / 100000,
          lng: Math.round(newPos.lng * 100000) / 100000
        };

        setIsCustomCenter(true);

        if (dragMode === 'entire_shape' && dragStartCenter && initialVerticesOnDrag) {
          const dLat = newPos.lat - dragStartCenter.lat;
          const dLng = newPos.lng - dragStartCenter.lng;
          const shifted = initialVerticesOnDrag.map(([lat, lng]) => [
            Math.round((lat + dLat) * 100000) / 100000,
            Math.round((lng + dLng) * 100000) / 100000
          ]);
          emitChanges(shifted, newCenter);
        } else {
          emitChanges(vertices, newCenter);
        }

        dragStartCenter = null;
        initialVerticesOnDrag = null;
      });

      centroidMarkerRef.current.addLayer(centerMarker);

      // Midpoint '+' Handles (Click or drag to split walls)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const [lat1, lng1] = vertices[i];
        const [lat2, lng2] = vertices[j];
        const midLat = (lat1 + lat2) / 2;
        const midLng = (lng1 + lng2) / 2;

        const midIcon = L.divIcon({
          className: 'midpoint-handle',
          html: `<div style="
            width: 20px; 
            height: 20px; 
            background: rgba(28, 112, 21, 0.85); 
            border: 2px dashed #ffffff; 
            border-radius: 50%; 
            box-shadow: 0 0 8px rgba(28, 112, 21, 0.6);
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
            font-size: 11px;
            user-select: none;
            touch-action: none;
          ">+</div>`,
          iconSize: [20, 20],
          iconAnchor: [10, 10]
        });

        const midMarker = L.marker([midLat, midLng], {
          draggable: true,
          autoPan: false,
          icon: midIcon
        });

        midMarker.on('dragstart', () => {
          if (mapInstanceRef.current) mapInstanceRef.current.dragging.disable();
        });

        midMarker.on('click', () => {
          const insertPt = [Math.round(midLat * 100000) / 100000, Math.round(midLng * 100000) / 100000];
          const next = [...vertices];
          next.splice(i + 1, 0, insertPt);
          updateVerticesOnly(next);
        });

        midMarker.on('dragend', (e) => {
          if (mapInstanceRef.current) mapInstanceRef.current.dragging.enable();
          const newPos = e.target.getLatLng();
          const insertPt = [Math.round(newPos.lat * 100000) / 100000, Math.round(newPos.lng * 100000) / 100000];
          const next = [...vertices];
          next.splice(i + 1, 0, insertPt);
          updateVerticesOnly(next);
        });

        midpointMarkersGroupRef.current.addLayer(midMarker);
      }

    } else if (n > 0) {
      polygonLayerRef.current.setLatLngs([]);
      polylineLayerRef.current.setLatLngs(vertices);
    } else {
      polygonLayerRef.current.setLatLngs([]);
      polylineLayerRef.current.setLatLngs([]);
    }

    // Touch-Friendly Corner Handles (#1, #2, #3...)
    vertices.forEach(([lat, lng], idx) => {
      const vertexIcon = L.divIcon({
        className: 'vertex-handle',
        html: `<div style="
          width: 30px; 
          height: 30px; 
          background: ${idx === 0 ? '#10b981' : '#2d8a24'}; 
          border: 2.5px solid #ffffff; 
          border-radius: 50%; 
          box-shadow: 0 0 14px rgba(28, 112, 21, 0.95);
          cursor: grab;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 12px;
          user-select: none;
          touch-action: none;
        ">${idx + 1}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15]
      });

      const marker = L.marker([lat, lng], {
        draggable: true,
        autoPan: false,
        icon: vertexIcon
      });

      const popupContent = document.createElement('div');
      popupContent.style.fontSize = '12px';
      popupContent.innerHTML = `
        <b>Corner #${idx + 1}</b><br/>
        <span style="font-family: monospace; font-size: 11px; color: #4b5563;">${lat.toFixed(5)}, ${lng.toFixed(5)}</span><br/>
        <button id="del-btn-${idx}" style="
          margin-top: 6px; 
          padding: 4px 8px; 
          background: #ef4444; 
          color: white; 
          border: none; 
          border-radius: 6px; 
          font-size: 11px; 
          font-weight: bold; 
          cursor: pointer;
        ">🗑️ Delete Corner</button>
      `;

      marker.bindPopup(popupContent);

      marker.on('popupopen', () => {
        const btn = document.getElementById(`del-btn-${idx}`);
        if (btn) {
          btn.onclick = () => {
            if (vertices.length <= 3) {
              alert('A polygon boundary requires at least 3 vertices.');
              return;
            }
            const next = vertices.filter((_, i) => i !== idx);
            updateVerticesOnly(next);
          };
        }
      });

      marker.on('dragstart', () => {
        if (mapInstanceRef.current) mapInstanceRef.current.dragging.disable();
      });

      marker.on('drag', (e) => {
        const newPos = e.target.getLatLng();
        const updated = [...vertices];
        updated[idx] = [
          Math.round(newPos.lat * 100000) / 100000,
          Math.round(newPos.lng * 100000) / 100000
        ];
        if (polygonLayerRef.current && updated.length >= 3) {
          polygonLayerRef.current.setLatLngs(updated);
        }
      });

      marker.on('dragend', (e) => {
        if (mapInstanceRef.current) mapInstanceRef.current.dragging.enable();

        const newPos = e.target.getLatLng();
        const updated = [...vertices];
        updated[idx] = [
          Math.round(newPos.lat * 100000) / 100000,
          Math.round(newPos.lng * 100000) / 100000
        ];
        updateVerticesOnly(updated);
      });

      vertexMarkersGroupRef.current.addLayer(marker);
    });
  }, [vertices, centerPoint, dragMode, isCustomCenter, emitChanges, updateVerticesOnly]);

  // Snap Center Pin back to exact geometric middle
  const handleSnapToGeometricCentroid = () => {
    if (vertices.length < 3) return;
    const geomCenter = calculateGeometricCentroid(vertices);
    setIsCustomCenter(false);
    emitChanges(vertices, geomCenter);
  };

  // Transform Actions: Scale
  const handleScaleShape = (factor) => {
    if (vertices.length < 3) return;
    const center = centerPoint;
    const scaled = vertices.map(([lat, lng]) => [
      Math.round((center.lat + factor * (lat - center.lat)) * 100000) / 100000,
      Math.round((center.lng + factor * (lng - center.lng)) * 100000) / 100000
    ]);
    emitChanges(scaled, center);
  };

  // Transform Actions: Rotate
  const handleRotateShape = (deg) => {
    if (vertices.length < 3) return;
    const center = centerPoint;
    const rad = (deg * Math.PI) / 180;
    const cosLat = Math.cos(center.lat * (Math.PI / 180));

    const rotated = vertices.map(([lat, lng]) => {
      const dy = lat - center.lat;
      const dx = (lng - center.lng) * cosLat;
      const dxRot = dx * Math.cos(rad) - dy * Math.sin(rad);
      const dyRot = dx * Math.sin(rad) + dy * Math.cos(rad);
      return [
        Math.round((center.lat + dyRot) * 100000) / 100000,
        Math.round((center.lng + dxRot / cosLat) * 100000) / 100000
      ];
    });
    emitChanges(rotated, center);
  };

  // Footprint Builders (Centers smoothly without breaking camera)
  const handleSpawnLShape = () => {
    const center = centerPoint;
    const lShape = generateLShapeAround(center.lat, center.lng, radiusMeters || 120);
    emitChanges(lShape, center);
    if (mapInstanceRef.current && lShape.length >= 3) {
      mapInstanceRef.current.fitBounds(L.polygon(lShape).getBounds().pad(0.3));
    }
  };

  const handleSpawnUShape = () => {
    const center = centerPoint;
    const uShape = generateUShapeAround(center.lat, center.lng, radiusMeters || 120);
    emitChanges(uShape, center);
    if (mapInstanceRef.current && uShape.length >= 3) {
      mapInstanceRef.current.fitBounds(L.polygon(uShape).getBounds().pad(0.3));
    }
  };

  const handleSpawnBox = () => {
    const center = centerPoint;
    const box = generateBoxAround(center.lat, center.lng, radiusMeters || 100);
    emitChanges(box, center);
    if (mapInstanceRef.current && box.length >= 3) {
      mapInstanceRef.current.fitBounds(L.polygon(box).getBounds().pad(0.3));
    }
  };

  const handleSpawnHexagon = () => {
    const center = centerPoint;
    const hex = generateHexagonAround(center.lat, center.lng, radiusMeters || 100);
    emitChanges(hex, center);
    if (mapInstanceRef.current && hex.length >= 3) {
      mapInstanceRef.current.fitBounds(L.polygon(hex).getBounds().pad(0.3));
    }
  };

  const handleClearPolygon = () => {
    emitChanges([], centerPoint);
  };

  // Move the whole boundary (keeping its shape) so its center sits at newCenter
  const moveShapeTo = (lat, lng) => {
    const newCenter = { lat: Math.round(lat * 100000) / 100000, lng: Math.round(lng * 100000) / 100000 };
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([lat, lng], 18);
    }
    setIsCustomCenter(true);
    if (vertices.length >= 3) {
      const dLat = newCenter.lat - centerPoint.lat;
      const dLng = newCenter.lng - centerPoint.lng;
      const shifted = vertices.map(([vLat, vLng]) => [
        Math.round((vLat + dLat) * 100000) / 100000,
        Math.round((vLng + dLng) * 100000) / 100000
      ]);
      emitChanges(shifted, newCenter);
    } else {
      emitChanges(generateLShapeAround(newCenter.lat, newCenter.lng, radiusMeters || 120), newCenter);
    }
  };

  // Place search (OpenStreetMap, no API key)
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);

  const handleSearch = async (e) => {
    e?.preventDefault?.();
    if (!searchQuery.trim()) return;
    setSearching(true);
    setSearchError(null);
    try {
      const results = await searchPlaces(searchQuery);
      setSearchResults(results);
      if (results.length === 0) setSearchError('No places found. Try a shorter name, e.g. "MMSU Batac".');
    } catch (err) {
      setSearchError(err.message);
    } finally {
      setSearching(false);
    }
  };

  const handlePickSearchResult = (r) => {
    setSearchResults([]);
    setSearchQuery(r.name.split(',')[0]);
    moveShapeTo(r.lat, r.lng);
  };

  const handlePickCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        moveShapeTo(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => {
        alert('Could not retrieve current location: ' + err.message);
      },
      { enableHighAccuracy: true }
    );
  };

  const maxRadius = calculateMaxRadiusFromCenter(vertices, centerPoint);

  return (
    <div className="space-y-3">
      
      {/* Primary Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-brand-500/20 text-brand-700">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-bold text-gray-900 block">Interactive Geofence Canvas</span>
            <span className="text-[10px] text-gray-600 font-mono">
              {vertices.length} Corners • Center: {centerPoint.lat.toFixed(4)}, {centerPoint.lng.toFixed(4)}
              {isCustomCenter ? <span className="text-amber-700 font-bold ml-1.5">(Custom Pin 📍)</span> : <span className="text-brand-700 ml-1.5">(Auto Centroid)</span>}
            </span>
          </div>
        </div>

        {/* Global Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          
          <button
            type="button"
            onClick={handleSnapToGeometricCentroid}
            className="px-2.5 py-1.5 rounded-xl bg-gray-50 hover:bg-gray-100 text-brand-700 border border-gray-300 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
            title="Snap the Center Pin to the exact geometric middle of the polygon"
          >
            <Crosshair className="w-3.5 h-3.5 text-brand-700" />
            <span>Auto-Center</span>
          </button>

          <button
            type="button"
            onClick={handlePickCurrentLocation}
            className="px-2.5 py-1.5 rounded-xl bg-brand-500/20 hover:bg-brand-500/30 text-brand-700 border border-brand-500/30 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
            title="Snap to device GPS"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>My GPS</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="px-2.5 py-1.5 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-300 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
            title={isFullscreen ? 'Collapse Canvas' : 'Expand Fullscreen Canvas'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5 text-brand-700" />}
            <span>{isFullscreen ? 'Collapse' : 'Expand'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowHelp(!showHelp)}
            className="p-1.5 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-600 hover:text-gray-900 border border-gray-200 transition-colors"
            title="Toggle Guide"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Place search */}
      <div className="relative">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(e); }}
              placeholder="Search a place, e.g. MMSU Batac Gymnasium"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-gray-300 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
            />
          </div>
          <button
            type="button"
            onClick={handleSearch}
            disabled={searching || !searchQuery.trim()}
            className="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>Find</span>
          </button>
        </div>
        {searchError && <p className="mt-1.5 text-xs text-rose-700">{searchError}</p>}
        {searchResults.length > 0 && (
          <ul className="absolute z-30 mt-1 w-full max-h-64 overflow-auto rounded-xl bg-white border border-gray-200 shadow-lg divide-y divide-gray-100">
            {searchResults.map((r, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => handlePickSearchResult(r)}
                  className="w-full text-left px-3 py-2.5 text-sm hover:bg-brand-50 cursor-pointer"
                >
                  <span className="font-semibold text-gray-900 block truncate">{r.name.split(',')[0]}</span>
                  <span className="text-xs text-gray-500 block truncate">{r.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-1.5 text-[11px] text-gray-500">Picking a result moves the boundary there. Use the layer button on the map (top-right) to switch between Street and Satellite view.</p>
      </div>

      {/* Building Footprint Templates & Center Drag Mode Switcher */}
      <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between flex-wrap gap-2 text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] text-gray-600 font-bold uppercase tracking-wider flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-brand-700" />
            Templates:
          </span>
          <button
            type="button"
            onClick={handleSpawnLShape}
            className="px-2.5 py-1 rounded-lg bg-brand-500/20 hover:bg-brand-500/30 text-brand-700 border border-brand-500/30 font-bold text-[11px] cursor-pointer"
            title="Spawn 6-point L-Shaped Building footprint"
          >
            🏛️ L-Shape (6 pts)
          </button>
          <button
            type="button"
            onClick={handleSpawnUShape}
            className="px-2.5 py-1 rounded-lg bg-gold-500/20 hover:bg-gold-500/30 text-gold-700 border border-gold-500/30 font-bold text-[11px] cursor-pointer"
            title="Spawn 8-point U-Shaped Courtyard footprint"
          >
            🏛️ U-Shape (8 pts)
          </button>
          <button
            type="button"
            onClick={handleSpawnBox}
            className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-300 font-bold text-[11px] cursor-pointer"
          >
            Square Box (4 pts)
          </button>
          <button
            type="button"
            onClick={handleSpawnHexagon}
            className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-300 font-bold text-[11px] cursor-pointer"
          >
            Hexagon (6 pts)
          </button>
        </div>

        {/* Center Star Pin Drag Mode Switcher */}
        <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-xl border border-gray-200">
          <span className="text-[10px] text-gray-600 font-bold px-1 uppercase">Star (★) Drag:</span>
          <button
            type="button"
            onClick={() => setDragMode('center_only')}
            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
              dragMode === 'center_only'
                ? 'bg-amber-500 text-gray-900 shadow-md shadow-amber-500/15'
                : 'text-gray-600 hover:text-gray-900'
            }`}
            title="Dragging the star moves ONLY the center pin without moving building corners"
          >
            📍 Move Center Only
          </button>
          <button
            type="button"
            onClick={() => setDragMode('entire_shape')}
            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
              dragMode === 'entire_shape'
                ? 'bg-brand-600 text-white shadow-md shadow-brand-600/15'
                : 'text-gray-600 hover:text-gray-900'
            }`}
            title="Dragging the star moves all building corners together across the map"
          >
            📦 Move Whole Building
          </button>
        </div>
      </div>

      {/* Transform Bar (Scale & Rotate) */}
      <div className="px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between text-xs flex-wrap gap-2">
        <div className="flex items-center gap-1 flex-wrap">
          <span className="text-[10px] text-gray-600 font-bold uppercase tracking-wider">Transform:</span>
          <button
            type="button"
            onClick={() => handleScaleShape(1.1)}
            disabled={vertices.length < 3}
            className="px-2 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-300 text-[10px] font-bold disabled:opacity-40"
            title="Scale larger (+10%)"
          >
            Scale +10%
          </button>
          <button
            type="button"
            onClick={() => handleScaleShape(0.9)}
            disabled={vertices.length < 3}
            className="px-2 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-300 text-[10px] font-bold disabled:opacity-40"
            title="Scale smaller (-10%)"
          >
            Scale -10%
          </button>
          <button
            type="button"
            onClick={() => handleRotateShape(-15)}
            disabled={vertices.length < 3}
            className="p-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-300 disabled:opacity-40"
            title="Rotate 15° Left"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleRotateShape(15)}
            disabled={vertices.length < 3}
            className="p-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-300 disabled:opacity-40"
            title="Rotate 15° Right"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleClearPolygon}
          disabled={vertices.length === 0}
          className="px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-700 border border-rose-500/30 text-[10px] font-bold disabled:opacity-40 flex items-center gap-1 cursor-pointer"
          title="Clear all corners"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear Canvas</span>
        </button>
      </div>

      {/* Guide Banner */}
      {showHelp && (
        <div className="p-3 rounded-xl bg-brand-50 border border-brand-500/30 text-[11px] text-gray-700 space-y-1 animate-in fade-in">
          <div className="font-bold text-brand-700 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Venue Center & Boundary Guide:
          </div>
          <ul className="list-disc pl-4 space-y-0.5 text-gray-600">
            <li><strong className="text-amber-700">Move Center Pin (★):</strong> Drag the Gold Star to place the venue center exactly over the stage, podium, or main entrance gate. Your custom center stays locked even when reshaping corners!</li>
            <li><strong className="text-brand-700">Auto-Center Button:</strong> Click "Auto-Center" to snap the center star back to the exact geometric center of the shape.</li>
            <li><strong className="text-gray-900">Carve In-Between Corners:</strong> Click or drag any dashed <strong className="text-brand-700">(+) midpoint handle</strong> to split any wall into an L-shape.</li>
            <li><strong className="text-gray-900">Delete Corner:</strong> Tap any corner pin and click "🗑️ Delete Corner".</li>
          </ul>
        </div>
      )}

      {/* Leaflet Map Canvas */}
      <div className="relative">
        <div
          ref={mapContainerRef}
          style={{ height: isFullscreen ? '500px' : '300px' }}
          className="w-full rounded-2xl border border-gray-200 shadow-2xl z-10 overflow-hidden transition-all duration-300"
        />

        {/* Floating Tip Overlay */}
        <div className="absolute bottom-2 left-2 z-20 glass-panel px-2.5 py-1 rounded-lg border border-gray-300 text-[10px] text-gray-700 backdrop-blur-md flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
          <span>Gold Star (★) is Center Pin • Drag corners to reshape</span>
        </div>
      </div>

      {/* Statistics Strip */}
      <div className="grid grid-cols-3 gap-2 text-center text-xs bg-gray-100 p-2.5 rounded-xl border border-gray-200">
        <div>
          <span className="text-[10px] text-gray-500 uppercase block font-medium">Boundary Shape</span>
          <span className="font-bold text-gray-900 font-mono">{vertices.length} Corners</span>
        </div>
        <div>
          <span className="text-[10px] text-gray-500 uppercase block font-medium">Venue Center Pin</span>
          <span className="font-mono text-amber-700 text-[11px]">
            {centerPoint.lat.toFixed(4)}, {centerPoint.lng.toFixed(4)}
          </span>
        </div>
        <div>
          <span className="text-[10px] text-gray-500 uppercase block font-medium">Bounding Sphere</span>
          <span className="font-bold text-gold-700 font-mono">~{maxRadius}m</span>
        </div>
      </div>

    </div>
  );
}
