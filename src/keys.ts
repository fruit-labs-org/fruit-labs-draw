const mac = /Mac/.test(navigator.platform);

// Shortcuts are written the Mac way in the code: "⌘⇧S" shows as "Ctrl+Shift+S" elsewhere.
export const keys = (shortcut: string) =>
  mac ? shortcut : shortcut.replace("⌘", "Ctrl+").replace("⇧", "Shift+");
