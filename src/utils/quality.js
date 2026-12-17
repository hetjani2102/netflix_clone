/**
 * Determines real stream quality (HD vs CAM Print vs Pre-Release) from TMDB metadata
 * and release_dates (Type 4 = Digital, Type 5 = Physical, Type 6 = TV, Type 2/3 = Theatrical).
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

    const hasTheatrical = releaseEntries.some(
      (r) => (r.type === 1 || r.type === 2 || r.type === 3) && r.date <= now
    );
    if (hasTheatrical) {
      const earliestPast = releaseEntries
        .filter((r) => r.date <= now)
        .map((r) => r.date.getTime())
        .sort((a, b) => a - b)[0];
      const daysSinceRelease = earliestPast
        ? (now.getTime() - earliestPast) / (1000 * 60 * 60 * 24)
        : 0;

      if (daysSinceRelease <= 65) {
        return {
          badgeText: "CAM",
          label: "CAM Print",
          description:
            "Currently in theaters only — streaming in CAM Print quality until Digital HD release.",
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

    return {
      badgeText: "SOON",
      label: "Pre-Release",
      description: `Scheduled for ${item?.release_date || "upcoming release"}.`,
      isCam: false,
      isHD: false,
      isUpcoming: true,
    };
  }

  // Lightweight fallback for list cards using item.release_date
  const relStr = item?.release_date;
  if (!relStr) {
    return {
      badgeText: "HD",
      label: "HD 1080p",
      description: "Available in HD streaming quality.",
      isCam: false,
      isHD: true,
      isUpcoming: false,
    };
  }

  const relDate = new Date(relStr);
  if (relDate > now) {
    return {
      badgeText: "SOON",
      label: "Pre-Release",
      description: `Scheduled for ${relStr}.`,
      isCam: false,
      isHD: false,
      isUpcoming: true,
    };
  }

  const daysOld = (now.getTime() - relDate.getTime()) / (1000 * 60 * 60 * 24);
  if (daysOld <= 45) {
    return {
      badgeText: "CAM",
      label: "CAM Print",
      description:
        "Recent theater release — may be CAM Print until Digital HD release.",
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
