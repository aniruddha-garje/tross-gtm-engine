/* Tile maps: one square per region, laid out roughly like the map. US states and Indian states and UTs. */
import { h } from "./ui.js";
import { regionName, GEO_TYPE } from "./core.js";

const US = [
  ["AK", 0, 0], ["ME", 0, 10],
  ["VT", 1, 9], ["NH", 1, 10],
  ["WA", 2, 0], ["ID", 2, 1], ["MT", 2, 2], ["ND", 2, 3], ["MN", 2, 4], ["IL", 2, 5], ["WI", 2, 6], ["MI", 2, 7], ["NY", 2, 8], ["RI", 2, 9], ["MA", 2, 10],
  ["OR", 3, 0], ["NV", 3, 1], ["WY", 3, 2], ["SD", 3, 3], ["IA", 3, 4], ["IN", 3, 5], ["OH", 3, 6], ["PA", 3, 7], ["NJ", 3, 8], ["CT", 3, 9],
  ["CA", 4, 0], ["UT", 4, 1], ["CO", 4, 2], ["NE", 4, 3], ["MO", 4, 4], ["KY", 4, 5], ["WV", 4, 6], ["VA", 4, 7], ["MD", 4, 8], ["DE", 4, 9],
  ["AZ", 5, 1], ["NM", 5, 2], ["KS", 5, 3], ["AR", 5, 4], ["TN", 5, 5], ["NC", 5, 6], ["SC", 5, 7], ["DC", 5, 8],
  ["OK", 6, 3], ["LA", 6, 4], ["MS", 6, 5], ["AL", 6, 6], ["GA", 6, 7],
  ["HI", 7, 0], ["TX", 7, 3], ["FL", 7, 8]
];
const IN = [
  ["JK", 0, 3], ["LA", 0, 4],
  ["CH", 1, 1], ["PB", 1, 2], ["HP", 1, 3], ["UT", 1, 4],
  ["RJ", 2, 1], ["HR", 2, 2], ["DL", 2, 3], ["UP", 2, 4], ["BR", 2, 5], ["SK", 2, 6], ["AR", 2, 9],
  ["GJ", 3, 0], ["MP", 3, 2], ["JH", 3, 5], ["WB", 3, 6], ["AS", 3, 8], ["NL", 3, 9],
  ["DH", 4, 0], ["MH", 4, 1], ["CT", 4, 3], ["OD", 4, 5], ["ML", 4, 7], ["MN", 4, 9],
  ["GA", 5, 1], ["TG", 5, 2], ["TR", 5, 7], ["MZ", 5, 8],
  ["KA", 6, 1], ["AP", 6, 2],
  ["LD", 7, 0], ["KL", 7, 1], ["TN", 7, 2], ["PY", 7, 3], ["AN", 7, 6]
];
export const hasTiles = () => GEO_TYPE === "us" || GEO_TYPE === "india";

export function tileGrid(onPick, classFor, labelFor) {
  const layout = GEO_TYPE === "india" ? IN : US;
  const cols = GEO_TYPE === "india" ? 10 : 11;
  const grid = h("div", { class: "tilemap" + (GEO_TYPE === "india" ? " is-india" : ""), role: "group", "aria-label": GEO_TYPE === "india" ? "Map of Indian states" : "Map of US states" });
  const at = {}; layout.forEach(t => { at[t[1] + "-" + t[2]] = t[0]; });
  const cells = {};
  for (let r = 0; r < 8; r++) for (let c = 0; c < cols; c++) {
    const st = at[r + "-" + c];
    if (!st) { grid.append(h("div", { class: "tile is-gap", "aria-hidden": "true" })); continue; }
    const b = h("button", { class: "tile", type: "button", "aria-label": regionName(st) }, h("b", null, st), h("span", null, ""));
    b.addEventListener("click", () => onPick(st));
    cells[st] = b; grid.append(b);
  }
  grid.update = sel => Object.keys(cells).forEach(st => {
    cells[st].className = "tile " + classFor(st) + (st === sel ? " is-sel" : "");
    cells[st].lastChild.textContent = labelFor(st);
  });
  return grid;
}
