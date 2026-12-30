/**
 * Appearance presets for the Payr SDK, ported from the SDK demo.
 * Each preset is the `appearance` object passed to `PAYR.init({ appearance })`.
 * `classic` is `undefined` (omit `appearance`) to use the SDK's built-in defaults.
 */

export interface AppearanceTextRole {
  fontSize?: string;
  fontWeight?: string;
}

export interface AppearanceConfig {
  borderRadius?: string;
  primaryColor?: string;
  fontFamily?: string;
  text?: {
    header?: AppearanceTextRole;
    subtitle?: AppearanceTextRole;
    body?: AppearanceTextRole;
  };
}

export interface AppearancePreset {
  label: string;
  appearance: AppearanceConfig | undefined;
}

/**
 * Mirrors the SDK's built-in `DEFAULT_SDK_APPEARANCE` integrator-facing fields.
 * Shown in the snippet for the `classic` preset (same as omitting `appearance`).
 */
export const PAYR_CLASSIC_DEFAULT_APPEARANCE: AppearanceConfig = {
  borderRadius: "1rem",
  primaryColor: "#28c0e9",
  fontFamily: "trebuchet_sans",
  text: {
    header: { fontSize: "18px", fontWeight: "600" },
    subtitle: { fontSize: "13px", fontWeight: "600" },
    body: { fontSize: "12px", fontWeight: "500" },
  },
};

export const APPEARANCE_PRESETS: Record<string, AppearancePreset> = {
  classic: {
    label: "Payr classic",
    appearance: undefined,
  },
  corporateEnterprise: {
    label: "Enterprise / corporate",
    appearance: {
      borderRadius: "8px",
      primaryColor: "#1e3a5f",
      fontFamily: "verdana_sans",
      text: {
        header: { fontSize: "1.125rem", fontWeight: "600" },
        subtitle: { fontSize: "11px", fontWeight: "700" },
        body: { fontSize: "13px", fontWeight: "500" },
      },
    },
  },
  materialAccent: {
    label: "Material-style blue",
    appearance: {
      borderRadius: "4px",
      primaryColor: "#1a73e8",
      fontFamily: "arial_sans",
      text: {
        header: { fontSize: "1.125rem", fontWeight: "600" },
        body: { fontSize: "12px", fontWeight: "500" },
      },
    },
  },
  indigoFintech: {
    label: "Indigo payments UI",
    appearance: {
      borderRadius: "8px",
      primaryColor: "#5b4ddb",
      fontFamily: "verdana_sans",
      text: {
        header: { fontSize: "1.2rem", fontWeight: "700" },
        subtitle: { fontSize: "12px", fontWeight: "600" },
        body: { fontSize: "13px", fontWeight: "500" },
      },
    },
  },
  editorialSerif: {
    label: "Editorial / newspaper",
    appearance: {
      borderRadius: "2px",
      primaryColor: "#7f1d1d",
      fontFamily: "times_serif",
      text: {
        header: { fontSize: "1.25rem", fontWeight: "700" },
        subtitle: { fontSize: "12px", fontWeight: "700" },
        body: { fontSize: "12px", fontWeight: "500" },
      },
    },
  },
  retailGreen: {
    label: "Retail / commerce green",
    appearance: {
      borderRadius: "8px",
      primaryColor: "#047857",
      fontFamily: "arial_sans",
      text: {
        header: { fontSize: "1.1rem", fontWeight: "600" },
        subtitle: { fontSize: "13px", fontWeight: "600" },
        body: { fontSize: "12px", fontWeight: "500" },
      },
    },
  },
  friendlyRounded: {
    label: "Friendly / rounded consumer",
    appearance: {
      borderRadius: "1.75rem",
      primaryColor: "#e11d48",
      fontFamily: "tahoma_sans",
      text: {
        subtitle: { fontSize: "12px", fontWeight: "600" },
        body: { fontSize: "13px", fontWeight: "500" },
      },
    },
  },
  publicClarity: {
    label: "Public-sector clarity",
    appearance: {
      borderRadius: "3px",
      primaryColor: "#1d70b8",
      fontFamily: "verdana_sans",
      text: {
        header: { fontSize: "1.15rem", fontWeight: "700" },
        subtitle: { fontSize: "13px", fontWeight: "700" },
        body: { fontSize: "14px", fontWeight: "500" },
      },
    },
  },
  softMinimal: {
    label: "Soft minimal",
    appearance: {
      borderRadius: "14px",
      primaryColor: "#363636",
      fontFamily: "georgia_serif",
      text: {
        header: { fontSize: "1.2rem", fontWeight: "600" },
        body: { fontSize: "12px", fontWeight: "400" },
      },
    },
  },
  sharpDashboard: {
    label: "Sharp dashboard",
    appearance: {
      borderRadius: "4px",
      primaryColor: "#111827",
      fontFamily: "arial_sans",
      text: {
        header: { fontSize: "1.125rem", fontWeight: "700" },
        subtitle: { fontSize: "11px", fontWeight: "600" },
        body: { fontSize: "12px", fontWeight: "500" },
      },
    },
  },
};

export const FONT_FAMILY_OPTIONS = [
  { value: "trebuchet_sans", label: "Trebuchet (default)" },
  { value: "arial_sans", label: "Arial" },
  { value: "verdana_sans", label: "Verdana" },
  { value: "tahoma_sans", label: "Tahoma" },
  { value: "times_serif", label: "Times New Roman" },
  { value: "georgia_serif", label: "Georgia" },
];

/**
 * Live snippet of the `appearance` object to pass to `PAYR.init({ ... })` for a
 * given preset. For `classic`, shows the SDK's built-in defaults with a note.
 */
export function appearanceInitSnippet(presetKey: string): string {
  const preset = APPEARANCE_PRESETS[presetKey];
  if (!preset || preset.appearance === undefined) {
    const note =
      "// Default Payr classic (SDK built-in). Omit `appearance` on PAYR.init() to use these values.\n" +
      "// Derived tokens (e.g. primary hover, subtle fills) are computed from `primaryColor`.\n\n";
    return note + JSON.stringify({ appearance: PAYR_CLASSIC_DEFAULT_APPEARANCE }, null, 2);
  }
  return JSON.stringify({ appearance: preset.appearance }, null, 2);
}
