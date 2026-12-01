import { useEffect, useRef, useState } from "react";
import { GeoJSON, MapContainer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import divisions from "../assets/bd-divisions.json";

const NAVY = { fillColor: "#1e223c", weight: 1, opacity: 1, color: "white", fillOpacity: 1 };
const GREY = { fillColor: "#b8bdd0", weight: 1, opacity: 1, color: "white", fillOpacity: 1 };

export default function BangladeshMap({ counts }) {
  const [hovered, setHovered] = useState(null);

  // Lets the tooltip always read the newest counts
  const countsRef = useRef(counts);
  useEffect(() => {
    countsRef.current = counts;
  }, [counts]);

  // One tooltip per division
  function bindTooltip(layer, name) {
    if (!layer || layer.tooltipBound) return;
    layer.tooltipBound = true;
    layer.bindTooltip(
      () =>
        `<div style="text-align:center"><strong>${name} Division</strong><br/>` +
        `Students: ${countsRef.current?.[name] ?? 0}</div>`,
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
                style={hovered === name ? GREY : NAVY}
                eventHandlers={{
                  mouseover: () => setHovered(name),
                  mouseout: () => setHovered(null),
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