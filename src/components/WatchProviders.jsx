import React from "react";

/**
 * Renders official regional streaming platform chips returned by TMDB watch/providers.
 */
function WatchProviders({ providers, id, type, compact = false }) {
  if (!providers) return null;

  const list = [
    ...(providers.flatrate || []),
    ...(providers.free || []),
    ...(providers.rent || []),
  ]
    .filter((p, idx, arr) => arr.findIndex((x) => x.provider_id === p.provider_id) === idx)
    .slice(0, 8);

  if (list.length === 0) return null;

  const href = providers.link || `https://www.themoviedb.org/${type}/${id}/watch`;

  return (
    <div style={{ marginTop: compact ? "14px" : "0" }}>
      {compact ? (
        <p style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "8px" }}>
          Where to Watch (Official Platforms):
        </p>
      ) : (
        <h2 className="section_header">Where to Watch (Official Platforms)</h2>
      )}
      <div className="watch_providers_strip">
        {list.map((provider) => (
          <a
            key={provider.provider_id}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="watch_provider_chip"
            title={`Official listing on ${provider.provider_name}`}
          >
            {provider.logo_path && (
              <img
                src={`https://image.tmdb.org/t/p/w92${provider.logo_path}`}
                alt={provider.provider_name}
              />
            )}
            <span>{provider.provider_name}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

export default WatchProviders;
