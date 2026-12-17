/**
 * Determines stream quality (HD vs CAM Print vs Pre-Release) from TMDB metadata
 * and release_dates (Type 4 = Digital, Type 5 = Physical, Type 6 = TV, Type 2/3 = Theatrical).
 * List cards without release_dates default to HD for released titles so streaming/HD movies
 * are never mislabeled as CAM.
 */
export function getMediaQuality(item, explicitType) {
  const type =
    explicitType ||
    (item?.media_type === "tv" || item?.first_air_date || item?.number_of_seasons
      ? "tv"
      : "movie");

  const now = new Date();

  if (type === "tv") {
    const airDateStr = item?.first_air_date;
    if (airDateStr && new Date(airDateStr) > now) {
      return {
        badgeText: "SOON",
        label: "Upcoming Series",
        description: `Scheduled to premiere ${airDateStr}.`,
        isCam: false,
        isHD: false,
        isUpcoming: true,
      };
    }
    return {
      badgeText: "HD",
      label: "HD 1080p",
      description: "Available in Full HD streaming quality.",
      isCam: false,
      isHD: true,
      isUpcoming: false,
    };
  }

  // Movie quality check using detailed release_dates when available
  const releaseEntries = [];
  for (const country of item?.release_dates?.results || []) {
    for (const rd of country.release_dates || []) {
      if (rd?.release_date) {
        releaseEntries.push({
          type: rd.type,
          date: new Date(rd.release_date),
        });
      }
    }
  }

  if (releaseEntries.length > 0) {
    const hasDigitalOrPhysical = releaseEntries.some(
      (r) => (r.type === 4 || r.type === 5 || r.type === 6) && r.date <= now
    );
    if (hasDigitalOrPhysical) {
      return {
        badgeText: "HD",
        label: "HD 1080p",
        description: "Digital / Blu-ray HD release available.",
        isCam: false,
        isHD: true,
        isUpcoming: false,
      };
    }

    const theatricalPast = releaseEntries
      .filter((r) => (r.type === 2 || r.type === 3) && r.date <= now)
      .map((r) => r.date.getTime())
      .sort((a, b) => a - b);

    if (theatricalPast.length > 0) {
      const daysSinceTheatrical = (now.getTime() - theatricalPast[0]) / (1000 * 60 * 60 * 24);
      // Only flag CAM Print for brand-new theatrical-only releases within the first 14 days
      if (daysSinceTheatrical <= 14) {
        return {
          badgeText: "CAM",
          label: "CAM Print",
          description:
            "Brand-new theater release — may be CAM Print until Digital HD release.",
          isCam: true,
          isHD: false,
          isUpcoming: false,
        };
      }

      return {
        badgeText: "HD",
        label: "HD 1080p",
        description: "Available in HD streaming quality.",
        isCam: false,
        isHD: true,
        isUpcoming: false,
      };
    }

    const anyPast = releaseEntries.some((r) => r.date <= now);
    if (anyPast) {
      return {
        badgeText: "HD",
        label: "HD 1080p",
        description: "Available in HD streaming quality.",
        isCam: false,
        isHD: true,
        isUpcoming: false,
      };
    }

    return {
      badgeText: "SOON",
      label: "Pre-Release",
      description: `Scheduled for ${item?.release_date || "upcoming release"}.`,
      isCam: false,
      isHD: false,
      isUpcoming: true,
    };
  }

  // List cards without release_dates: only mark SOON if future, otherwise HD
  const relStr = item?.release_date;
  if (relStr && new Date(relStr) > now) {
    return {
      badgeText: "SOON",
      label: "Pre-Release",
      description: `Scheduled for ${relStr}.`,
      isCam: false,
      isHD: false,
      isUpcoming: true,
    };
  }

  return {
    badgeText: "HD",
    label: "HD 1080p",
    description: "Available in HD streaming quality.",
    isCam: false,
    isHD: true,
    isUpcoming: false,
  };
}
