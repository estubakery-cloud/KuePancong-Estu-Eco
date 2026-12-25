/**
 * ANSI Terminal Colors Utility
 */
const colors = {
    reset: "\x1b[0m",
    bright: "\x1b[1m",
    dim: "\x1b[2m",
    green: "\x1b[32m",
    yellow: "\x1b[33m",
    blue: "\x1b[34m",
    magenta: "\x1b[35m",
    cyan: "\x1b[36m",
    red: "\x1b[31m",
    gray: "\x1b[90m"
};

function format(color, text) {
    return `${colors[color] || ""}${text}${colors.reset}`;
}

module.exports = {
    colors,
    green: (text) => format("green", text),
    yellow: (text) => format("yellow", text),
    blue: (text) => format("blue", text),
    cyan: (text) => format("cyan", text),
    red: (text) => format("red", text),
    magenta: (text) => format("magenta", text),
    gray: (text) => format("gray", text),
    bold: (text) => format("bright", text)
};

