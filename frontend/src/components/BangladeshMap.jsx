import { useEffect, useMemo, useRef, useState } from "react";
import { GeoJSON, MapContainer } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const GEOJSON_URL =
  "https://raw.githubusercontent.com/ifahimreza/bangladesh-geojson/master/src/data/bangladesh.geojson";

const BASE = { fillColor: "#1e223c", weight: 1, opacity: 1, color: "white", fillOpacity: 0.85 };
const HOVER = { fillColor: "#267edc", weight: 1, opacity: 1, color: "white", fillOpacity: 1 };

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

const DIVISION_KEYS = ["division_name", "NAME_1", "ADM1_EN", "division", "Division", "DIVISION", "divisionName", "Div_Name", "name_1"];
const DISTRICT_KEYS = ["district_name", "NAME_2", "ADM2_EN", "district", "District", "DISTRICT", "districtName", "Dist_Name", "name_2"];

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

// A simple "centre" of a shape: the average of all its coordinate points
function center(feature) {
  let sumLng = 0;
  let sumLat = 0;
  let count = 0;
  const walk = (c) => {
    if (typeof c[0] === "number") {
      sumLng += c[0];
      sumLat += c[1];
      count += 1;
    } else {
      c.forEach(walk);
    }
  };
  walk(feature.geometry?.coordinates ?? []);
  return count ? [sumLng / count, sumLat / count] : null;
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
    const anchors = []; // shapes that know their division, with their centre

    for (const feature of geo.features ?? []) {
      const division = divisionOf(feature);
      if (division) {
        (groups[division] ??= []).push(feature);
        const c = center(feature);
        if (c) anchors.push({ division, c });
      } else {
        unmatched.push(feature);
      }
    }

    // A shape with no division data joins the division of its nearest neighbour
    let leftover = 0;
    for (const feature of unmatched) {
      const c = center(feature);
      let best = null;
      let bestDistance = Infinity;
      if (c) {
        for (const a of anchors) {
          const d = (a.c[0] - c[0]) ** 2 + (a.c[1] - c[1]) ** 2;
          if (d < bestDistance) {
            bestDistance = d;
            best = a.division;
          }
        }
      }
      if (best) (groups[best] ??= []).push(feature);
      else leftover += 1;
    }

    return {
      divisions: Object.entries(groups).map(([name, features]) => ({
        name,
        data: { type: "FeatureCollection", features },
      })),
      placed: unmatched.length - leftover,
      leftover,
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

      {parts && parts.placed > 0 && (
        <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>
          {parts.placed} small areas without division data were placed in the nearest division.
        </p>
      )}
      {parts && parts.leftover > 0 && (
        <p className="alert-error" style={{ marginTop: 8 }}>
          {parts.leftover} map shapes could not be placed in any division.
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