import React, { useMemo, useState } from 'react';
import { MapPin, Crosshair, Layers } from 'lucide-react';
import { ODISHA_LOCATIONS } from '../data/locations';

// Odisha state & urban corridor projection bounds
const BOUNDS = {
  minLat: 19.55,
  maxLat: 22.55,
  minLng: 83.75,
  maxLng: 86.25
};

function project(lat, lng, bounds = BOUNDS) {
  const x = ((Number(lng) - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * 100;
  const y = ((bounds.maxLat - Number(lat)) / (bounds.maxLat - bounds.minLat)) * 100;
  return {
    x: Math.max(4, Math.min(96, x)),
    y: Math.max(6, Math.min(94, y))
  };
}

function unproject(xPct, yPct, bounds = BOUNDS) {
  const lng = bounds.minLng + (xPct / 100) * (bounds.maxLng - bounds.minLng);
  const lat = bounds.maxLat - (yPct / 100) * (bounds.maxLat - bounds.minLat);
  return {
    lat: Number(lat.toFixed(4)),
    lng: Number(lng.toFixed(4))
  };
}

export function CivicMap({
  mode = 'picker', // 'picker' | 'hotspot'
  selectedLocation = null, // { district, ward, lat, lng }
  onSelectCoordinates = null,
  hotspots = [],
  selectedHotspot = null,
  onSelectHotspot = null
}) {
  const [focusDistrict, setFocusDistrict] = useState('ALL');
  const mapsApiKey = import.meta.env.VITE_MAPS_API_KEY;

  const activeBounds = useMemo(() => {
    if (focusDistrict === 'ALL' || !ODISHA_LOCATIONS[focusDistrict]) return BOUNDS;
    const c = ODISHA_LOCATIONS[focusDistrict].center;
    return {
      minLat: c.lat - 0.14,
      maxLat: c.lat + 0.14,
      minLng: c.lng - 0.16,
      maxLng: c.lng + 0.16
    };
  }, [focusDistrict]);

  const districtAnchors = useMemo(
    () =>
      Object.entries(ODISHA_LOCATIONS).map(([name, info]) => ({
        name,
        ...info.center,
        pos: project(info.center.lat, info.center.lng, activeBounds)
      })),
    [activeBounds]
  );

  function handleSvgClick(e) {
    if (mode !== 'picker' || !onSelectCoordinates) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    const coords = unproject(xPct, yPct, activeBounds);
    onSelectCoordinates(coords);
  }

  return (
    <div className="border border-slate-200 bg-white rounded">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
          <Layers className="w-3.5 h-3.5 text-slate-500" />
          <span>
            {mode === 'hotspot'
              ? 'Geographic Ward & Cluster Heatmap'
              : 'Interactive Location & Pin Selector'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={focusDistrict}
            onChange={(e) => setFocusDistrict(e.target.value)}
            className="text-xs border border-slate-300 bg-white rounded px-2 py-1 text-slate-700 focus:outline-none focus:border-blue-600"
            aria-label="Map region focus"
          >
            <option value="ALL">All Odisha Corridors</option>
            {Object.keys(ODISHA_LOCATIONS).map((d) => (
              <option key={d} value={d}>
                Focus: {d}
              </option>
            ))}
          </select>
          <span className="text-[11px] font-mono text-slate-500 border border-slate-200 bg-white px-1.5 py-0.5 rounded">
            {mapsApiKey ? 'Maps API Connected' : 'Civic GIS Grid'}
          </span>
        </div>
      </div>

      <div className="relative bg-[#eef2f6]">
        <svg
          viewBox="0 0 100 62"
          className={`w-full h-64 select-none ${mode === 'picker' ? 'cursor-crosshair' : ''}`}
          onClick={handleSvgClick}
        >
          {/* Coordinate graticule */}
          {[10, 20, 30, 40, 50].map((y) => (
            <line key={`h-${y}`} x1="0" y1={y} x2="100" y2={y} stroke="#dbe2ea" strokeWidth="0.25" />
          ))}
          {[15, 30, 45, 60, 75, 90].map((x) => (
            <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="62" stroke="#dbe2ea" strokeWidth="0.25" />
          ))}

          {/* Coastal / Corridor Reference Line */}
          <path
            d="M 8 48 Q 35 34, 62 38 T 94 22"
            fill="none"
            stroke="#cbd5e1"
            strokeWidth="0.7"
            strokeDasharray="1.5 1.2"
          />

          {/* District Reference Anchors */}
          {districtAnchors.map((d) => {
            const yScaled = (d.pos.y / 100) * 62;
            return (
              <g key={d.name}>
                <circle cx={d.pos.x} cy={yScaled} r="0.9" fill="#64748b" />
                <text
                  x={d.pos.x + 1.5}
                  y={yScaled + 0.8}
                  fontSize="2.3"
                  fill="#475569"
                  fontWeight="600"
                >
                  {d.name}
                </text>
              </g>
            );
          })}

          {/* Hotspot Clusters (Officer View) */}
          {mode === 'hotspot' &&
            hotspots.map((h) => {
              if (!h.latitude || !h.longitude) return null;
              const p = project(h.latitude, h.longitude, activeBounds);
              const cy = (p.y / 100) * 62;
              const radius = Math.min(7, 2.2 + h.total * 1.1);
              const isSelected =
                selectedHotspot &&
                selectedHotspot.district === h.district &&
                selectedHotspot.ward === h.ward;
              const fillColor =
                h.criticalOrBreached > 0
                  ? 'rgba(220, 38, 38, 0.22)'
                  : h.total >= 2
                    ? 'rgba(217, 119, 6, 0.22)'
                    : 'rgba(30, 64, 175, 0.20)';
              const strokeColor =
                h.criticalOrBreached > 0
                  ? '#b91c1c'
                  : h.total >= 2
                    ? '#b45309'
                    : '#1e40af';

              return (
                <g
                  key={`${h.district}-${h.ward}`}
                  className="cursor-pointer"
                  onClick={() => onSelectHotspot && onSelectHotspot(h)}
                >
                  <circle
                    cx={p.x}
                    cy={cy}
                    r={radius}
                    fill={fillColor}
                    stroke={strokeColor}
                    strokeWidth={isSelected ? '0.75' : '0.4'}
                  />
                  <circle cx={p.x} cy={cy} r="1.4" fill={strokeColor} />
                  <text
                    x={p.x}
                    y={cy + 0.5}
                    fontSize="1.6"
                    fill="#ffffff"
                    textAnchor="middle"
                    fontWeight="700"
                  >
                    {h.total}
                  </text>
                </g>
              );
            })}

          {/* Selected Citizen Pin (Picker Mode) */}
          {mode === 'picker' && selectedLocation?.lat && selectedLocation?.lng && (
            (() => {
              const p = project(selectedLocation.lat, selectedLocation.lng, activeBounds);
              const cy = (p.y / 100) * 62;
              return (
                <g>
                  <circle cx={p.x} cy={cy} r="3.4" fill="rgba(30, 64, 175, 0.16)" stroke="#1e40af" strokeWidth="0.35" />
                  <circle cx={p.x} cy={cy} r="1.3" fill="#1e40af" />
                </g>
              );
            })()
          )}
        </svg>

        {/* Legend / Coordinate Status Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-white border-t border-slate-200 text-[11px] text-slate-600">
          {mode === 'picker' ? (
            <>
              <span className="flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5 text-blue-700" />
                Click map to refine pin coordinates or select a ward above
              </span>
              <span className="font-mono tabular-nums text-slate-700">
                {selectedLocation?.lat && selectedLocation?.lng
                  ? `${Number(selectedLocation.lat).toFixed(4)}° N, ${Number(selectedLocation.lng).toFixed(4)}° E`
                  : 'No pin selected'}
              </span>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" /> Critical / SLA Breached
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" /> Repeat Ward Cluster
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-700 inline-block" /> Active Standard
                </span>
              </div>
              <span className="flex items-center gap-1 text-slate-500">
                <MapPin className="w-3 h-3" /> Click any cluster to inspect ward cases
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
