import { useEffect, useMemo, useRef, useState } from "react";
import { GeoJSON, MapContainer } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const GEOJSON_URL =
  "https://raw.githubusercontent.com/ifahimreza/bangladesh-geojson/master/src/data/bangladesh.geojson";

const BASE = { fillColor: "#1e223c", weight: 1, opacity: 1, color: "white", fillOpacity: 0.85 };
const HOVER = { fillColor: "#267edc", weight: 1, opacity: 1, color: "white", fillOpacity: 1 };
const UNMATCHED = { fillColor: "#b8bdd0", weight: 1, opacity: 1, color: "white", fillOpacity: 0.7 };

const norm = (text) => String(text).toLowerCase().replace(/[^a-z]/g, "");

// Division spellings in the map file -> the spelling in our database
const DIVISION_ALIASES = {
  barisal: "Barishal", barishal: "Barishal",
  chittagong: "Chattogram", chattogram: "Chattogram", chattagram: "Chattogram",
  dhaka: "Dhaka", dacca: "Dhaka",
  khulna: "Khulna",
  mymensingh: "Mymensingh", mymensing: "Mymensingh", maimansingh: "Mymensingh",
  rajshahi: "Rajshahi",
  rangpur: "Rangpur",
  sylhet: "Sylhet",
};

// Fallback: a shape that only has a district name is placed in its division
const DISTRICTS = {
  Barishal: ["barguna", "barisal", "barishal", "bhola", "jhalokati", "jhalakathi", "patuakhali", "pirojpur"],
  Chattogram: ["bandarban", "brahmanbaria", "chandpur", "chittagong", "chattogram", "comilla", "cumilla", "coxsbazar", "coxbazar", "feni", "khagrachhari", "khagrachari", "lakshmipur", "noakhali", "rangamati"],
  Dhaka: ["dhaka", "faridpur", "gazipur", "gopalganj", "kishoreganj", "madaripur", "manikganj", "munshiganj", "narayanganj", "narsingdi", "rajbari", "shariatpur", "tangail"],
  Khulna: ["bagerhat", "chuadanga", "jashore", "jessore", "jhenaidah", "jhenidah", "khulna", "kushtia", "magura", "meherpur", "narail", "satkhira"],
  Mymensingh: ["jamalpur", "mymensingh", "netrokona", "sherpur"],
  Rajshahi: ["bogura", "bogra", "joypurhat", "naogaon", "natore", "chapainawabganj", "nawabganj", "pabna", "rajshahi", "sirajganj"],
  Rangpur: ["dinajpur", "gaibandha", "kurigram", "lalmonirhat", "nilphamari", "panchagarh", "rangpur", "thakurgaon"],
  Sylhet: ["habiganj", "moulvibazar", "maulvibazar", "sunamganj", "sylhet"],
};
const DISTRICT_TO_DIVISION = Object.fromEntries(
  Object.entries(DISTRICTS).flatMap(([division, list]) => list.map((d) => [d, division]))
);

const DIVISION_KEYS = ["NAME_1", "ADM1_EN", "division", "Division", "DIVISION", "division_name", "divisionName", "Div_Name", "name_1", "name", "NAME"];
const DISTRICT_KEYS = ["NAME_2", "ADM2_EN", "district", "District", "DISTRICT", "district_name", "districtName", "Dist_Name", "name_2"];

function divisionOf(feature) {
  const props = feature.properties ?? {};

  for (const key of DIVISION_KEYS) {
    if (!props[key]) continue;
    const text = norm(props[key]);
    const alias = Object.keys(DIVISION_ALIASES).find((a) => text.startsWith(a));
    if (alias) return DIVISION_ALIASES[alias];
  }
  for (const key of DISTRICT_KEYS) {
    if (!props[key]) continue;
    const division = DISTRICT_TO_DIVISION[norm(props[key])];
    if (division) return division;
  }
  return null;
}

export default function BangladeshMap({ counts }) {
  const [geo, setGeo] = useState(null);
  const [error, setError] = useState("");
  const [hovered, setHovered] = useState(null);

  // Lets the tooltip always read the newest counts
  const countsRef = useRef(counts);
  useEffect(() => {
    countsRef.current = counts;
  }, [counts]);

  useEffect(() => {
    fetch(GEOJSON_URL)
      .then((res) => {
        if (!res.ok) throw new Error("bad response");
        return res.json();
      })
      .then(setGeo)
      .catch(() => setError("Could not load the map data. Check your internet connection and refresh."));
  }, []);

  // Group the many small shapes into 8 divisions, once
  const parts = useMemo(() => {
    if (!geo) return null;
    const groups = {};
    const unmatched = [];
    for (const feature of geo.features ?? []) {
      const division = divisionOf(feature);
      if (division) (groups[division] ??= []).push(feature);
      else unmatched.push(feature);
    }
    const collection = (features) => ({ type: "FeatureCollection", features });
    return {
      divisions: Object.entries(groups).map(([name, features]) => ({ name, data: collection(features) })),
      unmatched: collection(unmatched),
      unmatchedCount: unmatched.length,
      sample: unmatched[0]?.properties ?? null,
    };
  }, [geo]);

  // One tooltip for the whole division
  function bindTooltip(layer, division) {
    if (!layer || layer.tooltipBound) return;
    layer.tooltipBound = true;
    layer.bindTooltip(
      () =>
        `<div style="text-align:center"><strong>${division} Division</strong><br/>` +
        `Students: ${countsRef.current?.[division] ?? 0}</div>`,
      { sticky: true }
    );
  }

  return (
    <div>
      <div
        className="map-wrapper"
        style={{ height: 500, background: "#f8f9fc" }}
        onMouseLeave={() => setHovered(null)}
      >
        {!geo && !error && <div className="map-msg">Loading map data...</div>}
        {error && <div className="map-msg" style={{ color: "#c62828" }}>{error}</div>}

        {parts && (
          <MapContainer
            bounds={[[20.6, 88.0], [26.7, 92.7]]}
            scrollWheelZoom={false}
            preferCanvas
            style={{ height: "100%", width: "100%" }}
          >
            {parts.unmatchedCount > 0 && (
              <GeoJSON key="unmatched" data={parts.unmatched} style={UNMATCHED} interactive={false} />
            )}
            {parts.divisions.map(({ name, data }) => (
              <GeoJSON
                key={name}
                data={data}
                style={hovered === name ? HOVER : BASE}
                eventHandlers={{
                  mouseover: () => setHovered(name),
                  mouseout: () => setHovered(null),
                }}
                ref={(layer) => bindTooltip(layer, name)}
              />
            ))}
          </MapContainer>
        )}
      </div>

      {parts && parts.unmatchedCount > 0 && (
        <p className="alert-error" style={{ marginTop: 12 }}>
          {parts.unmatchedCount} map shapes could not be matched to a division (shown in grey).
          Please send me this line: {JSON.stringify(parts.sample).slice(0, 400)}
        </p>
      )}

      <div className="map-chips">
        {Object.entries(counts).map(([division, n]) => (
          <span className="chip" key={division}>{division}: <strong>{n}</strong></span>
        ))}
      </div>
    </div>
  );
}