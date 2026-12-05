/**
 * Static application metadata surfaced in the About settings section and the
 * journal. Kept in one place so version/licence copy never drifts between
 * screens. The product documentation is the source of truth for positioning.
 */
export const APP_META = {
  name: "ECOQUEST",
  tagline: "The Future Is in Your Hands",
  productLine: "Game edukasi simulasi pembangunan berkelanjutan di Nusantara Valley.",
  version: "0.1.0",
  license: "MIT License",
  licenseUrl: "https://github.com/KiandrAHD/ecoquest/blob/main/LICENSE",
  repository: "https://github.com/KiandrAHD/ecoquest",
  /** Persistence keys documented for the About / journal storage status. */
  storageKeys: {
    settings: "ecoquest.settings.v1",
    progress: "ecoquest.progress.v1",
    save: "ecoquest.save.v1",
  },
} as const;
