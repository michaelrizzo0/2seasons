"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import * as turf from "@turf/turf";

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "";

type LngLat = [number, number];
const DEFAULT_CENTER: LngLat = [-88.597, 42.531];
const RADIUS_CHOICES = [10, 15, 25, 35, 50, 75, 100, 150];

export default function ServiceAreas() {
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markerRef = useRef<mapboxgl.Marker | null>(null);
  const loadedRef = useRef(false);

  const [center, setCenter] = useState<LngLat>(DEFAULT_CENTER);
  const [radiusMi, setRadiusMi] = useState<number>(50);

  // search
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [liveOn, setLiveOn] = useState(false);

  // zips
  const [zips, setZips] = useState<string[]>([]);
  const [zipOpen, setZipOpen] = useState(false);
  const [zipMenuOpen, setZipMenuOpen] = useState(false);
  const [zipQuery, setZipQuery] = useState("");

  /* ---------------- Map bootstrap ---------------- */
  useEffect(() => {
    if (mapRef.current) return;

    const map = new mapboxgl.Map({
      container: "map",
      style: "mapbox://styles/mapbox/satellite-streets-v12",
      center,
      zoom: 9,
    });
    mapRef.current = map;

    map.once("style.load", () => {
      loadedRef.current = true;

      // area source + layers
      map.addSource("area", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] } as any,
      });
      map.addLayer({
        id: "area-fill",
        type: "fill",
        source: "area",
        paint: { "fill-color": "#0a84ff", "fill-opacity": 0.12 },
      });
      map.addLayer({
        id: "area-line",
        type: "line",
        source: "area",
        paint: { "line-color": "#0a84ff", "line-width": 2 },
      });

      putMarker(center);
      drawCircle(center, radiusMi, /*fit*/ true);

      addZoomControls();
      addStylePicker();
    });

    // handle container resize with debounce
    let resizeTimeout: any;
    const handleResize = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        if (mapRef.current) {
          mapRef.current.resize();
        }
      }, 150);
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      clearTimeout(resizeTimeout);
      try { map.remove(); } catch {}
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------------- Helpers ---------------- */
  function drawCircle(c: LngLat, miles: number, fit = false) {
    if (!loadedRef.current) return;
    const circle = turf.circle(c, miles, { units: "miles", steps: 128 });
    (mapRef.current!.getSource("area") as mapboxgl.GeoJSONSource).setData(
      circle as any
    );

    if (fit) {
      const b = turf.bbox(circle) as [number, number, number, number];
      mapRef.current!.fitBounds(
        [
          [b[0], b[1]],
          [b[2], b[3]],
        ],
        { padding: 80, duration: 450 }
      );
    }
  }

  function putMarker(c: LngLat) {
    const el = document.createElement("div");
    // Apple-like live dot
    el.style.width = "18px";
    el.style.height = "18px";
    el.style.borderRadius = "9999px";
    el.style.background = "#fff";
    el.style.boxShadow =
      "0 0 0 3px rgba(10,132,255,.45), inset 0 0 0 5px #0a84ff";
    el.style.willChange = "transform";

    const m = new mapboxgl.Marker({ element: el, draggable: true })
      .setLngLat(c)
      .addTo(mapRef.current!);

    // keep the dot visually sized but not “moving” off center
    const rescale = () => {
      const z = mapRef.current!.getZoom();
      const size = Math.max(14, Math.min(22, 14 + (z - 8) * 1.5));
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
    };
    rescale();
    mapRef.current!.on("zoom", rescale);

    m.on("dragend", () => {
      const p = m.getLngLat();
      const next: LngLat = [p.lng, p.lat];
      setCenter(next);
      drawCircle(next, radiusMi);
      setLiveOn(false);
    });

    markerRef.current = m;
  }

  function flyTo(next: LngLat, z = 12) {
    setCenter(next);
    markerRef.current?.setLngLat(next);
    mapRef.current!.flyTo({ center: next, zoom: z, essential: true });
    drawCircle(next, radiusMi);
  }

  function addZoomControls() {
    const map = mapRef.current!;
    const panel = document.createElement("div");
    panel.style.position = "absolute";
    panel.style.right = "14px";
    panel.style.bottom = "14px";
    panel.style.display = "grid";
    panel.style.gap = "6px";
    const mk = (txt: string, onClick: () => void) => {
      const b = document.createElement("button");
      b.textContent = txt;
      b.className = "pill"; // white outline style
      b.onclick = onClick;
      return b;
    };
    panel.appendChild(mk("+", () => map.zoomTo(map.getZoom() + 1)));
    panel.appendChild(mk("−", () => map.zoomTo(map.getZoom() - 1)));
    map.getContainer().appendChild(panel);
  }

  function addStylePicker() {
    const map = mapRef.current!;
    const wrap = document.createElement("div");
    wrap.style.position = "absolute";
    wrap.style.left = "14px";
    wrap.style.top = "14px";
    const sel = document.createElement("select");
    sel.className = "pill";
    [
      ["mapbox://styles/mapbox/light-v11", "Explore"],
      ["mapbox://styles/mapbox/streets-v12", "Driving"],
      ["mapbox://styles/mapbox/satellite-streets-v12", "Satellite"],
    ].forEach(([style, label]) => {
      const o = document.createElement("option");
      o.value = style;
      o.text = label;
      if (style.includes("satellite")) o.selected = true;
      sel.appendChild(o);
    });
    sel.onchange = () => map.setStyle(sel.value);
    wrap.appendChild(sel);
    map.getContainer().appendChild(wrap);
  }

  /* ---------------- Search (suggestions) ---------------- */
  let debounce: any;
  function onQueryChange(v: string) {
    setQuery(v);
    clearTimeout(debounce);
    if (!v.trim()) return setSuggestions([]);
    debounce = setTimeout(async () => {
      try {
        const u = new URL(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
            v
          )}.json`
        );
        u.searchParams.set("access_token", mapboxgl.accessToken!);
        u.searchParams.set("limit", "5");
        u.searchParams.set("country", "US");
        const r = await fetch(u.toString());
        const j = await r.json();
        setSuggestions(j?.features || []);
      } catch {
        setSuggestions([]);
      }
    }, 220);
  }

  function useLive() {
    if (!navigator.geolocation) {
      alert("Geolocation not available.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLiveOn(true);
        flyTo([pos.coords.longitude, pos.coords.latitude], 13);
      },
      (err) => alert(err.message || "Location failed."),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  /* ---------------- ZIP list ---------------- */
  useEffect(() => {
    if (!zipOpen) return;
    (async () => {
      const r = await fetch("/api/service-zips/list");
      const j = await r.json();
      setZips(j.postal_codes || []);
    })();
  }, [zipOpen]);

  const filteredZips = useMemo(
    () => zips.filter((z) => z.includes(zipQuery.trim())),
    [zips, zipQuery]
  );

  async function removeZip(z: string) {
    await fetch("/api/service-zips/remove", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postal_code: z }),
    });
    setZips((prev) => prev.filter((x) => x !== z));
  }

  async function exportCSV() {
    const r = await fetch("/api/service-zips/export");
    const blob = await r.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "service_zips.csv";
    a.click();
    URL.revokeObjectURL(url);
    setZipMenuOpen(false);
  }

  async function importCSV(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const text = await f.text();
    await fetch("/api/service-zips/import", {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: text,
    });
    if (zipOpen) {
      const r = await fetch("/api/service-zips/list");
      const j = await r.json();
      setZips(j.postal_codes || []);
    }
    setZipMenuOpen(false);
    e.target.value = "";
  }

  /* ---------------- Render ---------------- */
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6">
      <h1 className="text-2xl font-bold mt-6">Service Areas</h1>
      <p className="opacity-80 mt-1 mb-4">
        Move the pin, search an address/town, or use your location.
      </p>

      {/* Toolbar */}
      <div className="relative z-50 glass rounded-xl2 px-4 py-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
        <div className="flex items-center gap-2">
          <span className="h-11 inline-flex items-center font-medium">Radius</span>

          {/* THINNER ONLY HERE (dropdown) */}
          <select
            className="select--sm"
            value={radiusMi}
            onChange={(e) => {
              const v = Number(e.target.value);
              setRadiusMi(v);
              drawCircle(center, v, true);
            }}
          >
            {RADIUS_CHOICES.map((m) => (
              <option key={m} value={m}>
                {m} mi
              </option>
            ))}
          </select>

          {/* THINNER ONLY HERE (Apply button) */}
          <button
            onClick={() => drawCircle(center, radiusMi, true)}
            className="btn btn--sm btn-outline"
          >
            Apply
          </button>
        </div>

        <div className="flex-1" />

        {/* Search bar — BACK TO NORMAL SIZE */}
        <div className="relative">
          <input
            className="site-search"
            placeholder="Search map"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={(e) =>
              e.key === "Enter" &&
              suggestions[0] &&
              flyTo([suggestions[0].center[0], suggestions[0].center[1]], 12)
            }
          />
          {/* suggestions dropdown */}
          {suggestions.length > 0 && (
            <div className="absolute top-full mt-2 right-0 left-0 glass rounded-xl2 p-2 max-h-72 overflow-auto z-[90]">
              {suggestions.map((f: any) => (
                <button
                  key={f.id}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-foreground/10"
                  onClick={() => {
                    setQuery(f.place_name);
                    flyTo([f.center[0], f.center[1]], 12);
                    setSuggestions([]);
                    setLiveOn(false);
                  }}
                >
                  {f.place_name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Live button uses outline style until active (normal height retained) */}
        <button
          onClick={useLive}
          className={`btn-outline !h-11 ${liveOn ? "is-active" : ""}`}
        >
          Live
        </button>
      </div>

      {/* Save row */}
      <div className="relative z-20 mt-3 glass rounded-xl2 px-4 py-3 flex flex-wrap items-center gap-2">
        <input className="pill" placeholder="Save as: Office 1" />
        <button className="pill">Save location</button>
        <div className="ml-auto">
          <button className="pill">Save as default</button>
        </div>
      </div>

      {/* Map */}
      <div id="map" className="h-[560px] rounded-xl2 glass mt-4 relative overflow-hidden" />

      {/* Approved ZIP Codes */}
      <div className="mt-4 glass rounded-xl2">
        <div className="flex items-center justify-between p-4">
          <button onClick={() => setZipOpen((v) => !v)} className="text-left">
            <h2 className="font-semibold">
              Approved ZIP Codes{" "}
              {zips.length ? (
                <span className="opacity-70 text-sm">({zips.length})</span>
              ) : null}
            </h2>
            <p className="text-sm opacity-70">
              Manage service eligibility by ZIP.
            </p>
          </button>

        <div className="flex items-center gap-2">
            {zipOpen && (
              <input
                className="pill"
                placeholder="Search ZIP…"
                value={zipQuery}
                onChange={(e) => setZipQuery(e.target.value)}
              />
            )}
            <button onClick={() => setZipOpen((v) => !v)} className="pill">
              {zipOpen ? "Hide" : "Show"}
            </button>

            <div className="relative">
              <button
                onClick={() => setZipMenuOpen((v) => !v)}
                className="h-10 w-10 rounded-full pill grid place-items-center"
                aria-label="More"
              >
                ⋯
              </button>
              {zipMenuOpen && (
                <div className="absolute right-0 mt-2 glass rounded-xl2 p-2 z-[90]">
                  <button
                    onClick={exportCSV}
                    className="dropdown-item"
                  >
                    Export ZIPs (CSV)
                  </button>
                  <label className="dropdown-item cursor-pointer">
                    Import ZIPs (CSV)
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      className="hidden"
                      onChange={importCSV}
                    />
                  </label>
                </div>
              )}
            </div>
          </div>
        </div>

        {zipOpen && (
          <div className="px-4 pb-4">
            <div className="max-h-72 overflow-auto pr-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                {filteredZips.map((z) => (
                  <div
                    key={z}
                    className="glass px-3 py-2 rounded-xl2 flex items-center justify-between"
                  >
                    <span className="font-mono">{z}</span>
                    <button onClick={() => removeZip(z)} className="btn-dot" title="Delete">
                      ×
                    </button>
                  </div>
                ))}
                {!filteredZips.length && (
                  <div className="opacity-70">No ZIPs match.</div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
