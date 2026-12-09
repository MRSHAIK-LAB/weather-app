import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";

const PIN_ICON = L.divIcon({
  className: "custom-weather-pin",
  html: `<svg width="28" height="36" viewBox="0 0 28 36" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 0C6.3 0 0 6.3 0 14c0 10.5 14 22 14 22s14-11.5 14-22C28 6.3 21.7 0 14 0z" fill="#2563eb"/>
    <circle cx="14" cy="14" r="5.5" fill="#ffffff"/>
  </svg>`,
  iconSize: [28, 36],
  iconAnchor: [14, 36],
  popupAnchor: [0, -34],
});

export default function LocationMap({ lat, lon, placeName, mapInfo }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const radarLayerRef = useRef(null);

  const [showRadar, setShowRadar] = useState(true);
  const [useGoogleMaps, setUseGoogleMaps] = useState(false);

  useEffect(() => {
    if (useGoogleMaps || !containerRef.current || lat === undefined || lon === undefined) {
      return undefined;
    }

    if (!mapRef.current) {
      mapRef.current = L.map(containerRef.current, {
        center: [lat, lon],
        zoom: 10,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 18,
      }).addTo(mapRef.current);

      markerRef.current = L.marker([lat, lon], { icon: PIN_ICON })
        .addTo(mapRef.current)
        .bindPopup(placeName || `${lat.toFixed(3)}, ${lon.toFixed(3)}`);
    } else {
      mapRef.current.setView([lat, lon], 10);
      if (markerRef.current) {
        markerRef.current
          .setLatLng([lat, lon])
          .setPopupContent(placeName || `${lat.toFixed(3)}, ${lon.toFixed(3)}`);
      }
    }

    return undefined;
  }, [lat, lon, placeName, useGoogleMaps]);

  useEffect(() => {
    if (useGoogleMaps || !mapRef.current) return;

    if (radarLayerRef.current) {
      mapRef.current.removeLayer(radarLayerRef.current);
      radarLayerRef.current = null;
    }

    if (showRadar && mapInfo?.rainviewer_radar_tile_url) {
      radarLayerRef.current = L.tileLayer(mapInfo.rainviewer_radar_tile_url, {
        opacity: 0.65,
        zIndex: 400,
        attribution: "RainViewer Radar",
      }).addTo(mapRef.current);
    }
  }, [showRadar, mapInfo, useGoogleMaps]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [useGoogleMaps]);

  if (lat === undefined || lon === undefined) return null;

  return (
    <section className="card" aria-label="Interactive location and rain radar map">
      <div className="card-title" style={{ flexWrap: "wrap" }}>
        <span>Interactive Map &amp; Rain Radar</span>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {!useGoogleMaps && (
            <button
              type="button"
              className={`btn btn-sm ${showRadar ? "btn-primary" : ""}`}
              onClick={() => setShowRadar((prev) => !prev)}
              disabled={!mapInfo?.rainviewer_radar_tile_url}
              title={
                mapInfo?.rainviewer_radar_tile_url
                  ? "Toggle RainViewer live precipitation radar"
                  : "Radar tile unavailable"
              }
            >
              {showRadar ? "Rain Radar: ON" : "Rain Radar: OFF"}
            </button>
          )}
          {mapInfo?.google_maps_available && (
            <button
              type="button"
              className={`btn btn-sm ${useGoogleMaps ? "btn-primary" : ""}`}
              onClick={() => setUseGoogleMaps((prev) => !prev)}
            >
              {useGoogleMaps ? "Switch to Leaflet + Radar" : "Google Maps View"}
            </button>
          )}
        </div>
      </div>

      {useGoogleMaps && mapInfo?.google_maps_embed_url ? (
        <iframe
          title={`Google Map for ${placeName}`}
          src={mapInfo.google_maps_embed_url}
          className="leaflet-container-box"
          style={{ border: 0 }}
          loading="lazy"
          allowFullScreen
        />
      ) : (
        <div ref={containerRef} className="leaflet-container-box" />
      )}

      <p style={{ margin: "8px 0 0", fontSize: "0.76rem", color: "var(--text-muted)" }}>
        {useGoogleMaps
          ? "Showing Google Maps Embed."
          : mapInfo?.rainviewer_radar_tile_url
          ? "OpenStreetMap base layer with live RainViewer precipitation radar overlay."
          : "OpenStreetMap location view."}
      </p>
    </section>
  );
}
