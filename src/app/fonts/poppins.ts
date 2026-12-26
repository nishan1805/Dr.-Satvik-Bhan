import localFont from "next/font/local";

// Poppins, the one font of the app (see the Figma file and OFL.txt). The files live in the
// repo so that neither `dev` nor `build` depends on reaching Google Fonts.
// next/font needs literal values here, so the lists cannot be generated.
const latin = localFont({
  src: [
    { path: "./poppins-latin-400.woff2", weight: "400" },
    { path: "./poppins-latin-500.woff2", weight: "500" },
    { path: "./poppins-latin-600.woff2", weight: "600" },
    { path: "./poppins-latin-700.woff2", weight: "700" },
  ],
  variable: "--font-poppins",
  // Otherwise the fallback would be used before the extended file, for example for "₹".
  adjustFontFallback: false,
});

const latinExtended = localFont({
  src: [
    { path: "./poppins-latin-ext-400.woff2", weight: "400" },
    { path: "./poppins-latin-ext-500.woff2", weight: "500" },
    { path: "./poppins-latin-ext-600.woff2", weight: "600" },
    { path: "./poppins-latin-ext-700.woff2", weight: "700" },
  ],
  variable: "--font-poppins-ext",
  preload: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
});

/** Put on <html>; `font-sans` in globals.css reads these variables. */
export const fontVariables = `${latin.variable} ${latinExtended.variable}`;
