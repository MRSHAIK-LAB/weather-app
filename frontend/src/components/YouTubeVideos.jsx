import React from "react";

export default function YouTubeVideos({ videosData, loading }) {
  if (loading) {
    return (
      <section className="card full-span" aria-label="Travel videos loading">
        <h3 className="card-title">Travel Videos</h3>
        <div className="skeleton" style={{ height: 150 }} />
      </section>
    );
  }

  if (!videosData) return null;

  return (
    <section className="card full-span" aria-label="Travel videos for location">
      <h3 className="card-title">
        <span>Explore {videosData.query} — Travel Videos</span>
      </h3>

      {!videosData.available ? (
        <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-secondary)" }}>
          {videosData.reason ||
            "Travel videos are currently unavailable. Configure YOUTUBE_API_KEY in the backend to enable YouTube travel recommendations."}
        </p>
      ) : videosData.videos.length === 0 ? (
        <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-secondary)" }}>
          No travel videos found for this location.
        </p>
      ) : (
        <div className="videos-grid">
          {videosData.videos.map((vid) => (
            <a
              key={vid.video_id}
              href={vid.video_url}
              target="_blank"
              rel="noopener noreferrer"
              className="video-card"
            >
              {vid.thumbnail_url && (
                <img
                  src={vid.thumbnail_url}
                  alt={vid.title}
                  className="video-thumb"
                  loading="lazy"
                />
              )}
              <div className="video-body">
                <h4 className="video-title">{vid.title}</h4>
                <p className="video-channel">{vid.channel_title}</p>
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
