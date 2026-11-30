import type * as Monaco from "monaco-editor";

type Ui = {
  titlebar: string; titlebarFg: string;
  activity: string; activityFg: string; activityInactive: string; activityBorder: string;
  sidebar: string; sidebarFg: string;
  editor: string; editorFg: string;
  tabs: string; tabActive: string; tabActiveFg: string; tabInactive: string; tabInactiveFg: string; tabTop: string;
  panel: string;
  status: string; statusFg: string; statusDebug: string; statusDebugFg: string; remote: string; remoteFg: string;
  border: string; focus: string;
  hover: string; active: string; activeFg: string; inactiveSel: string;
  input: string; inputFg: string; inputBorder: string; placeholder: string;
  button: string; buttonFg: string; buttonHover: string; button2: string; button2Fg: string;
  badge: string; badgeFg: string; activityBadge: string;
  widget: string; widgetFg: string; widgetBorder: string; shadow: string;
  menuSel: string; menuSelFg: string;
  link: string; desc: string;
  modified: string; added: string; errorFg: string; warningFg: string; infoFg: string;
  scrollbar: string; scrollbarHover: string;
};

export type Theme = {
  id: string;
  label: string;
  type: "dark" | "light";
  ui: Ui;
  monaco: Monaco.editor.IStandaloneThemeData;
  terminal: Record<string, string>;
};

const darkAnsi = {
  black: "#000000", red: "#cd3131", green: "#0dbc79", yellow: "#e5e510", blue: "#2472c8", magenta: "#bc3fbc", cyan: "#11a8cd", white: "#e5e5e5",
  brightBlack: "#666666", brightRed: "#f14c4c", brightGreen: "#23d18b", brightYellow: "#f5f543", brightBlue: "#3b8eea", brightMagenta: "#d670d6", brightCyan: "#29b8db", brightWhite: "#e5e5e5",
};
const lightAnsi = {
  black: "#000000", red: "#cd3131", green: "#107c10", yellow: "#949800", blue: "#0451a5", magenta: "#bc05bc", cyan: "#0598bc", white: "#555555",
  brightBlack: "#666666", brightRed: "#cd3131", brightGreen: "#14ce14", brightYellow: "#b5ba00", brightBlue: "#0451a5", brightMagenta: "#bc05bc", brightCyan: "#0598bc", brightWhite: "#a5a5a5",
};

const status = { modified: "#E2C08D", added: "#81B88B", errorFg: "#F14C4C", warningFg: "#CCA700", infoFg: "#3794FF" };

const darkModern: Ui = {
  titlebar: "#181818", titlebarFg: "#CCCCCC",
  activity: "#181818", activityFg: "#D7D7D7", activityInactive: "#868686", activityBorder: "#0078D4",
  sidebar: "#181818", sidebarFg: "#CCCCCC",
  editor: "#1F1F1F", editorFg: "#CCCCCC",
  tabs: "#181818", tabActive: "#1F1F1F", tabActiveFg: "#FFFFFF", tabInactive: "#181818", tabInactiveFg: "#9D9D9D", tabTop: "#0078D4",
  panel: "#181818",
  status: "#181818", statusFg: "#CCCCCC", statusDebug: "#0078D4", statusDebugFg: "#FFFFFF", remote: "#0078D4", remoteFg: "#FFFFFF",
  border: "#2B2B2B", focus: "#0078D4",
  hover: "#2A2D2E", active: "#04395E", activeFg: "#FFFFFF", inactiveSel: "#37373D",
  input: "#313131", inputFg: "#CCCCCC", inputBorder: "#3C3C3C", placeholder: "#989898",
  button: "#0078D4", buttonFg: "#FFFFFF", buttonHover: "#026EC1", button2: "#313131", button2Fg: "#CCCCCC",
  badge: "#616161", badgeFg: "#F8F8F8", activityBadge: "#0078D4",
  widget: "#202020", widgetFg: "#CCCCCC", widgetBorder: "#313131", shadow: "rgba(0,0,0,0.36)",
  menuSel: "#0078D4", menuSelFg: "#FFFFFF",
  link: "#4DAAFC", desc: "#9D9D9D",
  ...status,
  scrollbar: "rgba(121,121,121,0.4)", scrollbarHover: "rgba(100,100,100,0.7)",
};

const themes: Theme[] = [
  {
    id: "dark-modern", label: "Dark Modern", type: "dark", ui: darkModern,
    monaco: {
      base: "vs-dark", inherit: true, rules: [],
      colors: {
        "editor.background": "#1F1F1F", "editor.foreground": "#CCCCCC", "editorLineNumber.foreground": "#6E7681",
        "editorLineNumber.activeForeground": "#CCCCCC", "editor.lineHighlightBorder": "#282828", "editorGutter.background": "#1F1F1F",
        "editorWidget.background": "#202020", "editorStickyScroll.background": "#1F1F1F", "editorStickyScroll.shadow": "#00000066",
      },
    },
    terminal: { background: "#181818", foreground: "#CCCCCC", cursor: "#CCCCCC", selectionBackground: "#264F78", ...darkAnsi },
  },
  {
    id: "light-modern", label: "Light Modern", type: "light",
    ui: {
      titlebar: "#F8F8F8", titlebarFg: "#1E1E1E",
      activity: "#F8F8F8", activityFg: "#1F1F1F", activityInactive: "#616161", activityBorder: "#005FB8",
      sidebar: "#F8F8F8", sidebarFg: "#3B3B3B",
      editor: "#FFFFFF", editorFg: "#3B3B3B",
      tabs: "#F8F8F8", tabActive: "#FFFFFF", tabActiveFg: "#3B3B3B", tabInactive: "#F8F8F8", tabInactiveFg: "#868686", tabTop: "#005FB8",
      panel: "#F8F8F8",
      status: "#F8F8F8", statusFg: "#3B3B3B", statusDebug: "#FD716C", statusDebugFg: "#000000", remote: "#005FB8", remoteFg: "#FFFFFF",
      border: "#E5E5E5", focus: "#005FB8",
      hover: "#F2F2F2", active: "#E8E8E8", activeFg: "#000000", inactiveSel: "#E4E6F1",
      input: "#FFFFFF", inputFg: "#3B3B3B", inputBorder: "#CECECE", placeholder: "#767676",
      button: "#005FB8", buttonFg: "#FFFFFF", buttonHover: "#0258A8", button2: "#E5E5E5", button2Fg: "#3B3B3B",
      badge: "#CCCCCC", badgeFg: "#3B3B3B", activityBadge: "#005FB8",
      widget: "#F8F8F8", widgetFg: "#3B3B3B", widgetBorder: "#E5E5E5", shadow: "rgba(0,0,0,0.16)",
      menuSel: "#005FB8", menuSelFg: "#FFFFFF",
      link: "#005FB8", desc: "#717171",
      modified: "#895503", added: "#587C0C", errorFg: "#E51400", warningFg: "#BF8803", infoFg: "#1A85FF",
      scrollbar: "rgba(100,100,100,0.4)", scrollbarHover: "rgba(100,100,100,0.7)",
    },
    monaco: {
      base: "vs", inherit: true, rules: [],
      colors: { "editor.background": "#FFFFFF", "editor.foreground": "#3B3B3B", "editorLineNumber.foreground": "#6E7681", "editorLineNumber.activeForeground": "#171184", "editor.lineHighlightBorder": "#EEEEEE", "editorStickyScroll.background": "#FFFFFF" },
    },
    terminal: { background: "#F8F8F8", foreground: "#3B3B3B", cursor: "#005FB8", selectionBackground: "#ADD6FF", ...lightAnsi },
  },
  {
    id: "dark-plus", label: "Dark+ (classic)", type: "dark",
    ui: {
      ...darkModern,
      titlebar: "#3C3C3C", titlebarFg: "#CCCCCC",
      activity: "#333333", activityFg: "#FFFFFF", activityInactive: "rgba(255,255,255,0.4)", activityBorder: "#FFFFFF",
      sidebar: "#252526", editor: "#1E1E1E", editorFg: "#D4D4D4",
      tabs: "#252526", tabActive: "#1E1E1E", tabInactive: "#2D2D2D", tabInactiveFg: "rgba(255,255,255,0.5)", tabTop: "transparent",
      panel: "#1E1E1E",
      status: "#007ACC", statusFg: "#FFFFFF", statusDebug: "#CC6633", remote: "#16825D", remoteFg: "#FFFFFF",
      border: "#3C3C3C", focus: "#007FD4",
      input: "#3C3C3C", inputBorder: "transparent", button: "#0E639C", buttonHover: "#1177BB", button2: "#3A3D41",
      badge: "#4D4D4D", activityBadge: "#007ACC", widget: "#252526", widgetBorder: "#454545", menuSel: "#04395E", link: "#3794FF", desc: "#CCCCCCB3",
    },
    monaco: { base: "vs-dark", inherit: true, rules: [], colors: { "editor.background": "#1E1E1E", "editor.foreground": "#D4D4D4" } },
    terminal: { background: "#1E1E1E", foreground: "#CCCCCC", cursor: "#FFFFFF", selectionBackground: "#264F78", ...darkAnsi },
  },
  {
    id: "monokai", label: "Monokai", type: "dark",
    ui: {
      ...darkModern,
      titlebar: "#1E1F1C", titlebarFg: "#CCCCCC",
      activity: "#272822", activityFg: "#F8F8F2", activityInactive: "#75715E", activityBorder: "#F8F8F2",
      sidebar: "#1E1F1C", sidebarFg: "#CCCCC7", editor: "#272822", editorFg: "#F8F8F2",
      tabs: "#1E1F1C", tabActive: "#272822", tabActiveFg: "#F8F8F2", tabInactive: "#34352F", tabInactiveFg: "#CCCCC7", tabTop: "transparent",
      panel: "#1E1F1C",
      status: "#414339", statusFg: "#F8F8F2", statusDebug: "#75715E", remote: "#AC6218", remoteFg: "#F8F8F2",
      border: "#414339", focus: "#99947C", hover: "#3E3D32", active: "#75715E", inactiveSel: "#414339",
      input: "#414339", inputBorder: "transparent", button: "#75715E", buttonHover: "#8A8570", button2: "#414339",
      badge: "#75715E", activityBadge: "#75715E", widget: "#1E1F1C", widgetBorder: "#414339", menuSel: "#75715E", link: "#66D9EF", desc: "#A59F85",
    },
    monaco: {
      base: "vs-dark", inherit: true,
      rules: [
        { token: "comment", foreground: "88846F" }, { token: "string", foreground: "E6DB74" }, { token: "number", foreground: "AE81FF" },
        { token: "keyword", foreground: "F92672" }, { token: "type", foreground: "66D9EF", fontStyle: "italic" }, { token: "identifier", foreground: "F8F8F2" },
        { token: "delimiter", foreground: "F8F8F2" }, { token: "keyword.json", foreground: "F92672" }, { token: "string.key.json", foreground: "A6E22E" },
      ],
      colors: { "editor.background": "#272822", "editor.foreground": "#F8F8F2", "editor.lineHighlightBackground": "#3E3D32", "editor.selectionBackground": "#878B9180", "editorCursor.foreground": "#F8F8F0", "editorLineNumber.foreground": "#90908A" },
    },
    terminal: { background: "#1E1F1C", foreground: "#F8F8F2", cursor: "#F8F8F0", selectionBackground: "#49483E", ...darkAnsi, green: "#A6E22E", yellow: "#E6DB74", magenta: "#F92672", cyan: "#66D9EF", brightGreen: "#A6E22E" },
  },
  {
    id: "tokyo-night", label: "Tokyo Night", type: "dark",
    ui: {
      ...darkModern,
      titlebar: "#16161E", titlebarFg: "#787C99",
      activity: "#16161E", activityFg: "#C0CAF5", activityInactive: "#3B3E52", activityBorder: "#3D59A1",
      sidebar: "#16161E", sidebarFg: "#787C99", editor: "#1A1B26", editorFg: "#A9B1D6",
      tabs: "#16161E", tabActive: "#1A1B26", tabActiveFg: "#A9B1D6", tabInactive: "#16161E", tabInactiveFg: "#545C7E", tabTop: "#3D59A1",
      panel: "#16161E",
      status: "#16161E", statusFg: "#787C99", statusDebug: "#3D59A1", remote: "#3D59A1", remoteFg: "#FFFFFF",
      border: "#101014", focus: "#545C7E", hover: "#13131A", active: "#202330", activeFg: "#C0CAF5", inactiveSel: "#1C1D29",
      input: "#14141B", inputFg: "#A9B1D6", inputBorder: "#0F0F14", button: "#3D59A1", buttonHover: "#4A69B8", button2: "#3B3E52",
      badge: "#7E83B2", badgeFg: "#16161E", activityBadge: "#3D59A1", widget: "#16161E", widgetBorder: "#101014", menuSel: "#3D59A1", link: "#7AA2F7", desc: "#515670",
    },
    monaco: {
      base: "vs-dark", inherit: true,
      rules: [
        { token: "comment", foreground: "565F89", fontStyle: "italic" }, { token: "string", foreground: "9ECE6A" }, { token: "number", foreground: "FF9E64" },
        { token: "keyword", foreground: "BB9AF7" }, { token: "type", foreground: "2AC3DE" }, { token: "identifier", foreground: "C0CAF5" },
        { token: "delimiter", foreground: "89DDFF" }, { token: "string.key.json", foreground: "7AA2F7" },
      ],
      colors: { "editor.background": "#1A1B26", "editor.foreground": "#A9B1D6", "editor.lineHighlightBackground": "#1E202E", "editor.selectionBackground": "#515C7E4D", "editorLineNumber.foreground": "#363B54", "editorLineNumber.activeForeground": "#737AA2", "editorCursor.foreground": "#C0CAF5" },
    },
    terminal: { background: "#16161E", foreground: "#A9B1D6", cursor: "#C0CAF5", selectionBackground: "#515C7E4D", ...darkAnsi, blue: "#7AA2F7", magenta: "#BB9AF7", green: "#9ECE6A", cyan: "#7DCFFF" },
  },
];

export const allThemes = themes;
export const themeById = (id: string) => themes.find((t) => t.id === id) || themes[0];

const cssVar = (k: string) => "--" + k.replace(/[A-Z0-9]/g, (m) => "-" + m.toLowerCase());

export function applyUiTheme(theme: Theme) {
  const root = document.documentElement;
  for (const [k, v] of Object.entries(theme.ui)) root.style.setProperty(cssVar(k), v);
  root.dataset.themeType = theme.type;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme.ui.titlebar);
}
