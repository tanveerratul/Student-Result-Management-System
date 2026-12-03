import { useEffect, useRef, useState } from "react";
import { GeoJSON, MapContainer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import divisions from "../assets/bd-divisions.json";

const base = { weight: 1, opacity: 1, color: "white", fillOpacity: 1 };
const NAVY = { ...base, fillColor: "#1e223c" };
const GREY = { ...base, fillColor: "#b8bdd0" };
const SELECTED = { ...base, fillColor: "#b8bdd0" };

export default function BangladeshMap({ counts, selected, onSelect }) {
  const [hovered, setHovered] = useState(null);

  // Lets the tooltip always read the newest counts
  const countsRef = useRef(counts);
  useEffect(() => {
    countsRef.current = counts;
  }, [counts]);

  function styleFor(name) {
    if (selected === name) return SELECTED;
    if (hovered === name) return GREY;
    return NAVY;
  }

  // One tooltip per division
  function bindTooltip(layer, name) {
    if (!layer || layer.tooltipBound) return;
    layer.tooltipBound = true;
    layer.bindTooltip(
      () =>
        `<div style="text-align:center"><strong>${name} Division</strong><br/>` +
        `Students: ${countsRef.current?.[name] ?? 0}<br/>` +
        `<span style="color:#6b6f85;font-size:12px">Click to list them</span></div>`,
      { sticky: true }
    );
  }

  return (
    <div>
      <div
        className="map-wrapper"
        style={{ height: 520, background: "#f8f9fc" }}
        onMouseLeave={() => setHovered(null)}
      >
        <MapContainer
          bounds={[[20.55, 87.95], [26.7, 92.75]]}
          boundsOptions={{ padding: [10, 10] }}
          zoomSnap={0.1}
          scrollWheelZoom={false}
          style={{ height: "100%", width: "100%" }}
        >
          {divisions.features.map((feature) => {
            const name = feature.properties.name;
            return (
              <GeoJSON
                key={name}
                data={feature}
                style={styleFor(name)}
                eventHandlers={{
                  mouseover: () => setHovered(name),
                  mouseout: () => setHovered(null),
                  click: () => onSelect?.(name),
                }}
                ref={(layer) => bindTooltip(layer, name)}
              />
            );
          })}
        </MapContainer>
      </div>

      <div className="map-chips">
        {Object.entries(counts).map(([division, n]) => (
          <span className="chip" key={division}>{division}: <strong>{n}</strong></span>
        ))}
      </div>
    </div>
  );
}