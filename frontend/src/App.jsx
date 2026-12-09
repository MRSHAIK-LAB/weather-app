import React, { useCallback, useEffect, useState } from "react";
import { apiRequest } from "./api/client";
import Header from "./components/Header";
import Footer from "./components/Footer";
import AboutModal from "./components/AboutModal";
import SearchBar from "./components/SearchBar";
import ErrorBanner from "./components/ErrorBanner";
import LoadingSkeleton from "./components/LoadingSkeleton";
import WeatherAlertBanner from "./components/WeatherAlertBanner";
import CurrentWeatherCard from "./components/CurrentWeatherCard";
import ForecastList from "./components/ForecastList";
import HourlyChart from "./components/HourlyChart";
import AirQualityCard from "./components/AirQualityCard";
import WearAdviceCard from "./components/WearAdviceCard";
import AiBriefCard from "./components/AiBriefCard";
import LocationMap from "./components/LocationMap";
import YouTubeVideos from "./components/YouTubeVideos";
import CompareMode from "./components/CompareMode";
import SavedRecordsPage from "./components/SavedRecordsPage";
import WeatherBackground from "./components/WeatherBackground";
import HomeHero from "./components/HomeHero";
import { getFoliageSeason, getWeatherScene } from "./utils/wmo";

const STORAGE_UNIT = "pma_weather_unit";
const STORAGE_THEME = "pma_weather_theme";
const STORAGE_FAVS = "pma_weather_favorites";
const STORAGE_RECENT = "pma_weather_recent";
const STORAGE_SCENE = "pma_weather_scene_preview";

const POPULAR_CITIES = [
  "Bengaluru",
  "New York",
  "London",
  "Tokyo",
  "12.97, 77.59",
  "Eiffel Tower",
];

function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [unit, setUnit] = useState(() => localStorage.getItem(STORAGE_UNIT) || "C");
  const [theme, setTheme] = useState(() => localStorage.getItem(STORAGE_THEME) || "light");
  const [scenePreview, setScenePreview] = useState(
    () => localStorage.getItem(STORAGE_SCENE) || "auto"
  );
  const [windOverride, setWindOverride] = useState(null);
  const [intensityOverride, setIntensityOverride] = useState(0.75);
  const [aboutOpen, setAboutOpen] = useState(false);

  const [favorites, setFavorites] = useState(() => readJsonStorage(STORAGE_FAVS, []));
  const [recentSearches, setRecentSearches] = useState(() => readJsonStorage(STORAGE_RECENT, []));

  const [loading, setLoading] = useState(false);
  const [extrasLoading, setExtrasLoading] = useState(false);
  const [serverWaking, setServerWaking] = useState(false);
  const [error, setError] = useState(null);
  const [lastRequestArgs, setLastRequestArgs] = useState(null);

  const [currentData, setCurrentData] = useState(null);
  const [forecastData, setForecastData] = useState(null);
  const [aqiData, setAqiData] = useState(null);
  const [mapInfo, setMapInfo] = useState(null);
  const [videosData, setVideosData] = useState(null);
  const [aiBrief, setAiBrief] = useState(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_UNIT, unit);
  }, [unit]);

  useEffect(() => {
    localStorage.setItem(STORAGE_THEME, theme);
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(STORAGE_SCENE, scenePreview);
  }, [scenePreview]);

  useEffect(() => {
    localStorage.setItem(STORAGE_FAVS, JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem(STORAGE_RECENT, JSON.stringify(recentSearches));
  }, [recentSearches]);

  const recordRecent = useCallback((loc) => {
    const label = loc.display_name || loc.name;
    setRecentSearches((prev) => {
      const filtered = prev.filter(
        (item) => item.label.toLowerCase() !== label.toLowerCase()
      );
      return [{ label, name: loc.name, lat: loc.lat, lon: loc.lon }, ...filtered].slice(0, 6);
    });
  }, []);

  const loadWeather = useCallback(
    async ({ q = null, lat = null, lon = null, explicitLoc = null }) => {
      setLastRequestArgs({ q, lat, lon, explicitLoc });
      setLoading(true);
      setExtrasLoading(true);
      setError(null);

      try {
        const queryParams =
          lat !== null && lon !== null
            ? `lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
            : `q=${encodeURIComponent(q)}`;

        const [curRes, fcRes] = await Promise.all([
          apiRequest(`/weather/current?${queryParams}`, { onWakeStatus: setServerWaking }),
          apiRequest(`/weather/forecast?${queryParams}`, { onWakeStatus: setServerWaking }),
        ]);

        const resolvedLoc = explicitLoc
          ? { ...curRes.location, ...explicitLoc, timezone: curRes.location.timezone }
          : curRes.location;

        setCurrentData({ ...curRes, location: resolvedLoc });
        setForecastData({ ...fcRes, location: resolvedLoc });
        recordRecent(resolvedLoc);
        setLoading(false);

        const rLat = resolvedLoc.lat;
        const rLon = resolvedLoc.lon;
        const rPlace = resolvedLoc.display_name || resolvedLoc.name;

        const [aqiRes, mapRes, vidRes, briefRes] = await Promise.all([
          apiRequest(`/weather/air-quality?lat=${rLat}&lon=${rLon}`).catch(() => null),
          apiRequest(`/maps?lat=${rLat}&lon=${rLon}`).catch(() => null),
          apiRequest(`/videos?q=${encodeURIComponent(rPlace)}`).catch(() => null),
          apiRequest(
            `/ai-brief?lat=${rLat}&lon=${rLon}&place=${encodeURIComponent(rPlace)}`
          ).catch(() => null),
        ]);

        setAqiData(aqiRes);
        setMapInfo(mapRes);
        setVideosData(vidRes);
        setAiBrief(briefRes);
      } catch (err) {
        setError(err);
        setLoading(false);
      } finally {
        setExtrasLoading(false);
      }
    },
    [recordRecent]
  );

  const handleUseMyLocation = (doneCb) => {
    if (!navigator.geolocation) {
      setError({
        error: "Geolocation unavailable",
        detail: "Your browser does not support Geolocation. Try searching by city or coordinates.",
      });
      doneCb();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        doneCb();
        loadWeather({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lon: Number(pos.coords.longitude.toFixed(5)),
        });
      },
      (geoErr) => {
        doneCb();
        const reason =
          geoErr.code === 1
            ? "Location permission was denied. Please allow location access or search manually."
            : "Could not determine your current position. Please search manually.";
        setError({ error: "Location access denied", detail: reason });
      },
      { timeout: 10000 }
    );
  };

  const isCurrentFavorite = Boolean(
    currentData?.location &&
      favorites.some(
        (f) =>
          Math.abs(f.lat - currentData.location.lat) < 0.01 &&
          Math.abs(f.lon - currentData.location.lon) < 0.01
      )
  );

  const toggleFavorite = (loc) => {
    setFavorites((prev) => {
      const exists = prev.some(
        (f) => Math.abs(f.lat - loc.lat) < 0.01 && Math.abs(f.lon - loc.lon) < 0.01
      );
      if (exists) {
        return prev.filter(
          (f) => !(Math.abs(f.lat - loc.lat) < 0.01 && Math.abs(f.lon - loc.lon) < 0.01)
        );
      }
      return [
        {
          name: loc.name,
          display_name: loc.display_name,
          lat: loc.lat,
          lon: loc.lon,
        },
        ...prev,
      ].slice(0, 8);
    });
  };

  const removeFavorite = (fav) => {
    setFavorites((prev) =>
      prev.filter(
        (f) => !(Math.abs(f.lat - fav.lat) < 0.01 && Math.abs(f.lon - fav.lon) < 0.01)
      )
    );
  };

  const autoScene = currentData?.current
    ? getWeatherScene(currentData.current.weather_code, currentData.current.is_day, theme)
    : getWeatherScene(null, true, theme);
  const weatherScene = scenePreview !== "auto" ? scenePreview : autoScene;
  const weatherThemeClass = `weather-${weatherScene}`;
  const effectiveWind =
    windOverride !== null
      ? windOverride
      : currentData?.current?.wind_speed_kmh ?? (weatherScene === "storm" ? 45 : 14);
  const effectiveWindDir = currentData?.current?.wind_direction_deg ?? 220;
  const foliageSeason = getFoliageSeason(
    scenePreview === "auto" ? currentData?.current?.temperature_c : null,
    weatherScene
  );

  return (
    <div className={`app-shell ${weatherThemeClass}`} data-theme={theme}>
      <WeatherBackground
        scene={weatherScene}
        season={foliageSeason}
        windSpeed={effectiveWind}
        windDirection={effectiveWindDir}
        intensity={intensityOverride}
      />
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        unit={unit}
        onToggleUnit={() => setUnit((u) => (u === "C" ? "F" : "C"))}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        onOpenAbout={() => setAboutOpen(true)}
      />

      <main className="main-content">
        <div className="container">
          {serverWaking && (
            <div className="banner banner-warning" role="status">
              <span>
                <strong>Backend waking up:</strong> The server may be starting from a free-tier
                cold start (~30–60s). Retrying automatically...
              </span>
            </div>
          )}

          {activeTab === "dashboard" && (
            <>
              <SearchBar
                onSearchQuery={(q) => loadWeather({ q })}
                onSelectLocation={(loc) =>
                  loadWeather({ lat: loc.lat, lon: loc.lon, explicitLoc: loc })
                }
                onUseMyLocation={handleUseMyLocation}
                favorites={favorites}
                recentSearches={recentSearches}
                onRemoveFavorite={removeFavorite}
                loading={loading}
              />

              <ErrorBanner
                error={error}
                onRetry={lastRequestArgs ? () => loadWeather(lastRequestArgs) : null}
                onDismiss={() => setError(null)}
              />

              {loading && <LoadingSkeleton />}

              {!loading && !currentData && (
                <HomeHero
                  popularCities={POPULAR_CITIES}
                  onQuickSearch={(city) => loadWeather({ q: city })}
                  scene={weatherScene}
                  windSpeed={effectiveWind}
                />
              )}

              {!loading && currentData && (
                <>
                  <WeatherAlertBanner
                    current={currentData.current}
                    todayForecast={forecastData?.daily?.[0]}
                  />

                  <div className="dashboard-grid">
                    <CurrentWeatherCard
                      location={currentData.location}
                      alternatives={currentData.alternatives}
                      current={currentData.current}
                      unit={unit}
                      isFavorite={isCurrentFavorite}
                      onToggleFavorite={toggleFavorite}
                      onPickAlternative={(alt) =>
                        loadWeather({ lat: alt.lat, lon: alt.lon, explicitLoc: alt })
                      }
                    />

                    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                      <AirQualityCard airQuality={aqiData} />
                      <WearAdviceCard
                        current={currentData.current}
                        todayForecast={forecastData?.daily?.[0]}
                      />
                    </div>

                    <ForecastList daily={forecastData?.daily} unit={unit} />
                    <HourlyChart hourly={forecastData?.hourly} unit={unit} />

                    <AiBriefCard brief={aiBrief} loading={extrasLoading && !aiBrief} />
                    <LocationMap
                      lat={currentData.location.lat}
                      lon={currentData.location.lon}
                      placeName={currentData.location.display_name}
                      mapInfo={mapInfo}
                    />

                    <YouTubeVideos
                      videosData={videosData}
                      loading={extrasLoading && !videosData}
                    />
                  </div>
                </>
              )}
            </>
          )}

          {activeTab === "compare" && (
            <CompareMode
              defaultLocation={currentData?.location}
              unit={unit}
              onWakeStatus={setServerWaking}
            />
          )}

          {activeTab === "records" && (
            <SavedRecordsPage unit={unit} onWakeStatus={setServerWaking} />
          )}
        </div>
      </main>

      <Footer
        onOpenAbout={() => setAboutOpen(true)}
        scenePreview={scenePreview}
        onChangeScenePreview={(s) => {
          setScenePreview(s);
          if (s === "auto") setWindOverride(null);
        }}
        windSpeed={effectiveWind}
        onChangeWindSpeed={setWindOverride}
        intensity={intensityOverride}
        onChangeIntensity={setIntensityOverride}
      />
      <AboutModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
}
