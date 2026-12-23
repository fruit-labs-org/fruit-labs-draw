// The drawing named on the command line. Windows and Linux pass a double-clicked file
// this way (some Linux desktops as a file:// address); macOS sends "open-file" instead.
const path = require("path");
const { fileURLToPath } = require("url");

module.exports = (argv, cwd) => {
  const files = argv.slice(1).filter((arg) => !arg.startsWith("-") && /\.(fruitdraw|fdraw|fboard)$/i.test(arg));
  const last = files.at(-1);
  if (!last) return null;
  try {
    return last.startsWith("file:") ? fileURLToPath(last) : path.resolve(cwd, last);
  } catch {
    return null;
  }
};
