var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// server.ts
var server_exports = {};
__export(server_exports, {
  default: () => server_default
});
module.exports = __toCommonJS(server_exports);
var import_crypto2 = __toESM(require("crypto"), 1);
var import_dotenv = __toESM(require("dotenv"), 1);
var import_express2 = __toESM(require("express"), 1);
var import_fs2 = __toESM(require("fs"), 1);
var import_path2 = __toESM(require("path"), 1);

// src/server/appStore.ts
var import_crypto = __toESM(require("crypto"), 1);
var import_express = __toESM(require("express"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_path = __toESM(require("path"), 1);
var UPLOAD_CATEGORIES = ["students", "coaches", "judges", "backgrounds", "documents"];
var DOCUMENT_KEYS = ["suthibat", "sitemap", "schedule", "orders", "invitation", "manual"];
var EVENT_DATE_TH = "\u0E27\u0E31\u0E19\u0E1E\u0E38\u0E18\u0E17\u0E35\u0E48 17 \u0E01\u0E38\u0E21\u0E20\u0E32\u0E1E\u0E31\u0E19\u0E18\u0E4C \u0E1E.\u0E28. 2570";
var EVENT_VENUE_TH = "\u0E27\u0E31\u0E14\u0E2B\u0E19\u0E2D\u0E07\u0E1A\u0E31\u0E27 \u0E15\u0E33\u0E1A\u0E25\u0E2B\u0E19\u0E2D\u0E07\u0E1A\u0E31\u0E27 \u0E2D\u0E33\u0E40\u0E20\u0E2D\u0E28\u0E35\u0E02\u0E23\u0E20\u0E39\u0E21\u0E34 \u0E08\u0E31\u0E07\u0E2B\u0E27\u0E31\u0E14\u0E2A\u0E38\u0E23\u0E34\u0E19\u0E17\u0E23\u0E4C";
var LEVELS_STANDARD = [
  "\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.4-\u0E1B.6)",
  "\u0E21\u0E31\u0E18\u0E22\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E15\u0E49\u0E19 (\u0E21.1-\u0E21.3)",
  "\u0E21\u0E31\u0E18\u0E22\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E21.4-\u0E21.6)"
];
var LEVELS_UNLIMITED = ["\u0E44\u0E21\u0E48\u0E08\u0E33\u0E01\u0E31\u0E14\u0E23\u0E30\u0E14\u0E31\u0E1A"];
var APP_COMPETITIONS = [
  { id: "comp-1", name: "\u0E01\u0E32\u0E23\u0E1A\u0E23\u0E23\u0E22\u0E32\u0E22\u0E18\u0E23\u0E23\u0E21", type: "\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27", teamSize: 1, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: "comp-2", name: "\u0E01\u0E32\u0E23\u0E40\u0E25\u0E48\u0E32\u0E19\u0E34\u0E17\u0E32\u0E19\u0E18\u0E23\u0E23\u0E21", type: "\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27", teamSize: 1, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: "comp-3", name: "\u0E01\u0E32\u0E23\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21 (\u0E0A\u0E32\u0E22)", type: "\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27", teamSize: 1, levels: LEVELS_STANDARD, requiresSongs: true },
  { id: "comp-4", name: "\u0E01\u0E32\u0E23\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21 (\u0E2B\u0E0D\u0E34\u0E07)", type: "\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27", teamSize: 1, levels: LEVELS_STANDARD, requiresSongs: true },
  { id: "comp-5", name: "\u0E01\u0E32\u0E23\u0E27\u0E32\u0E14\u0E20\u0E32\u0E1E\u0E25\u0E32\u0E22\u0E40\u0E2A\u0E49\u0E19", type: "\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27", teamSize: 1, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: "comp-6", name: "\u0E01\u0E32\u0E23\u0E40\u0E02\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E07\u0E04\u0E27\u0E32\u0E21\u0E41\u0E01\u0E49\u0E01\u0E23\u0E30\u0E17\u0E39\u0E49\u0E18\u0E23\u0E23\u0E21\u0E0A\u0E31\u0E49\u0E19\u0E15\u0E23\u0E35", type: "\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27", teamSize: 1, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: "comp-7", name: "\u0E15\u0E2D\u0E1A\u0E1B\u0E31\u0E0D\u0E2B\u0E32\u0E18\u0E23\u0E23\u0E21", type: "\u0E17\u0E35\u0E21\u0E25\u0E30 2 \u0E04\u0E19", teamSize: 2, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: "comp-8", name: "\u0E01\u0E32\u0E23\u0E01\u0E25\u0E48\u0E32\u0E27\u0E04\u0E33\u0E2D\u0E32\u0E23\u0E32\u0E18\u0E19\u0E32\u0E41\u0E25\u0E30\u0E16\u0E27\u0E32\u0E22\u0E17\u0E32\u0E19\u0E43\u0E19\u0E1E\u0E38\u0E17\u0E18\u0E28\u0E32\u0E2A\u0E19\u0E1E\u0E34\u0E18\u0E35", type: "\u0E17\u0E35\u0E21\u0E25\u0E30 5 \u0E04\u0E19", teamSize: 5, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: "comp-9", name: "\u0E01\u0E32\u0E23\u0E2A\u0E27\u0E14\u0E21\u0E19\u0E15\u0E4C\u0E2B\u0E21\u0E39\u0E48\u0E2A\u0E23\u0E23\u0E40\u0E2A\u0E23\u0E34\u0E0D\u0E1E\u0E23\u0E30\u0E23\u0E31\u0E15\u0E19\u0E15\u0E23\u0E31\u0E22\u0E17\u0E33\u0E19\u0E2D\u0E07\u0E2A\u0E23\u0E20\u0E31\u0E0D\u0E0D\u0E30 (\u0E2B\u0E0D\u0E34\u0E07\u0E25\u0E49\u0E27\u0E19)", type: "\u0E17\u0E35\u0E21\u0E25\u0E30 5 \u0E04\u0E19", teamSize: 5, levels: LEVELS_STANDARD, requiresSongs: false },
  { id: "comp-10", name: "\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E42\u0E15\u0E4A\u0E30\u0E2B\u0E21\u0E39\u0E48\u0E1A\u0E39\u0E0A\u0E32 \u0E2B\u0E21\u0E39\u0E48 7", type: "\u0E17\u0E35\u0E21\u0E25\u0E30 10 \u0E04\u0E19", teamSize: 10, levels: LEVELS_UNLIMITED, requiresSongs: false }
];
function isTwoRoundCompetition(compId) {
  return compId === "comp-3" || compId === "comp-4";
}
var COOKIE_NAME = "mb_app_session";
function getDefaultAppCriteria(compId) {
  switch (compId) {
    case "comp-1":
      return [
        { key: "dt1", label: "\u0E51) \u0E01\u0E32\u0E23\u0E1B\u0E23\u0E32\u0E01\u0E0F\u0E15\u0E31\u0E27\u0E41\u0E25\u0E30\u0E21\u0E32\u0E23\u0E22\u0E32\u0E17\u0E44\u0E17\u0E22", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "dt2", label: "\u0E52) \u0E01\u0E25\u0E48\u0E32\u0E27\u0E17\u0E31\u0E01\u0E17\u0E32\u0E22\u0E17\u0E35\u0E48\u0E1B\u0E23\u0E30\u0E0A\u0E38\u0E21 \u0E41\u0E25\u0E30\u0E2D\u0E32\u0E23\u0E31\u0E21\u0E20\u0E1A\u0E17", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "dt3", label: "\u0E53) \u0E40\u0E19\u0E37\u0E49\u0E2D\u0E2B\u0E32\u0E02\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E1A\u0E23\u0E23\u0E22\u0E32\u0E22\u0E21\u0E35\u0E04\u0E27\u0E32\u0E21\u0E15\u0E48\u0E2D\u0E40\u0E19\u0E37\u0E48\u0E2D\u0E07 \u0E21\u0E35\u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25\u0E41\u0E25\u0E30\u0E04\u0E27\u0E32\u0E21\u0E40\u0E2B\u0E21\u0E32\u0E30\u0E2A\u0E21\u0E01\u0E25\u0E21\u0E01\u0E25\u0E37\u0E19", max: 30, maxLabel: "\u0E53\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "dt4", label: "\u0E54) \u0E01\u0E32\u0E23\u0E43\u0E0A\u0E49\u0E20\u0E32\u0E29\u0E32 \u0E16\u0E49\u0E2D\u0E22\u0E04\u0E33\u0E2A\u0E33\u0E40\u0E19\u0E35\u0E22\u0E07 \u0E41\u0E25\u0E30\u0E2D\u0E2D\u0E01\u0E40\u0E2A\u0E35\u0E22\u0E07\u0E2D\u0E31\u0E01\u0E02\u0E23\u0E30\u0E04\u0E27\u0E1A\u0E01\u0E25\u0E49\u0E33\u0E0A\u0E31\u0E14\u0E40\u0E08\u0E19", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "dt5", label: "\u0E55) \u0E1A\u0E38\u0E04\u0E25\u0E34\u0E01\u0E25\u0E31\u0E01\u0E29\u0E13\u0E30 \u0E01\u0E32\u0E23\u0E43\u0E0A\u0E49\u0E2A\u0E32\u0E22\u0E15\u0E32 \u0E41\u0E25\u0E30\u0E25\u0E35\u0E25\u0E32\u0E17\u0E48\u0E32\u0E17\u0E32\u0E07", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "dt6", label: "\u0E56) \u0E01\u0E32\u0E23\u0E01\u0E25\u0E48\u0E32\u0E27\u0E2A\u0E23\u0E38\u0E1B\u0E08\u0E1A", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "dt7", label: "\u0E57) \u0E01\u0E32\u0E23\u0E23\u0E31\u0E01\u0E29\u0E32\u0E40\u0E27\u0E25\u0E32", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" }
      ];
    case "comp-2":
      return [
        { key: "st1", label: "\u0E51) \u0E21\u0E32\u0E23\u0E22\u0E32\u0E17\u0E44\u0E17\u0E22 \u0E01\u0E25\u0E48\u0E32\u0E27\u0E17\u0E31\u0E01\u0E17\u0E32\u0E22\u0E17\u0E35\u0E48\u0E1B\u0E23\u0E30\u0E0A\u0E38\u0E21 \u0E41\u0E25\u0E30\u0E2D\u0E32\u0E23\u0E31\u0E21\u0E20\u0E1A\u0E17", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "st2", label: "\u0E52) \u0E40\u0E19\u0E37\u0E49\u0E2D\u0E2B\u0E32\u0E2A\u0E32\u0E23\u0E30\u0E40\u0E19\u0E49\u0E19\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21 \u0E08\u0E23\u0E34\u0E22\u0E18\u0E23\u0E23\u0E21 \u0E21\u0E35\u0E02\u0E49\u0E2D\u0E04\u0E34\u0E14 \u0E04\u0E15\u0E34\u0E40\u0E15\u0E37\u0E2D\u0E19\u0E43\u0E08", max: 30, maxLabel: "\u0E53\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "st3", label: "\u0E53) \u0E01\u0E32\u0E23\u0E43\u0E0A\u0E49\u0E20\u0E32\u0E29\u0E32\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E15\u0E32\u0E21\u0E2D\u0E31\u0E01\u0E02\u0E23\u0E30\u0E41\u0E25\u0E30\u0E04\u0E27\u0E32\u0E21\u0E15\u0E48\u0E2D\u0E40\u0E19\u0E37\u0E48\u0E2D\u0E07\u0E43\u0E19\u0E01\u0E32\u0E23\u0E40\u0E25\u0E48\u0E32", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "st4", label: "\u0E54) \u0E1A\u0E38\u0E04\u0E25\u0E34\u0E01\u0E20\u0E32\u0E1E \u0E19\u0E49\u0E33\u0E40\u0E2A\u0E35\u0E22\u0E07 \u0E41\u0E25\u0E30\u0E25\u0E35\u0E25\u0E32\u0E17\u0E48\u0E32\u0E17\u0E32\u0E07", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "st6", label: "\u0E56) \u0E04\u0E27\u0E32\u0E21\u0E04\u0E34\u0E14\u0E23\u0E34\u0E40\u0E23\u0E34\u0E48\u0E21\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E2A\u0E23\u0E23\u0E04\u0E4C \u0E01\u0E32\u0E23\u0E43\u0E0A\u0E49\u0E2A\u0E37\u0E48\u0E2D \u0E2D\u0E38\u0E1B\u0E01\u0E23\u0E13\u0E4C\u0E40\u0E2B\u0E21\u0E32\u0E30\u0E2A\u0E21", max: 15, maxLabel: "\u0E51\u0E55 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "st7", label: "\u0E57) \u0E43\u0E0A\u0E49\u0E40\u0E27\u0E25\u0E32\u0E15\u0E32\u0E21\u0E01\u0E33\u0E2B\u0E19\u0E14", max: 5, maxLabel: "\u0E55 \u0E04\u0E30\u0E41\u0E19\u0E19" }
      ];
    case "comp-3":
    case "comp-4":
      return [
        { key: "fs1", label: "\u0E51) \u0E19\u0E49\u0E33\u0E40\u0E2A\u0E35\u0E22\u0E07 \u0E04\u0E27\u0E32\u0E21\u0E44\u0E1E\u0E40\u0E23\u0E32\u0E30\u0E02\u0E2D\u0E07\u0E40\u0E2A\u0E35\u0E22\u0E07", max: 30, maxLabel: "30 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "fs2", label: "\u0E52) \u0E40\u0E17\u0E04\u0E19\u0E34\u0E04\u0E01\u0E32\u0E23\u0E02\u0E31\u0E1A\u0E23\u0E49\u0E2D\u0E07", max: 20, maxLabel: "20 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "fs3", label: "3) \u0E08\u0E31\u0E07\u0E2B\u0E27\u0E30 \u0E17\u0E33\u0E19\u0E2D\u0E07 \u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07", max: 25, maxLabel: "25 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "fs4", label: "4) \u0E2D\u0E31\u0E01\u0E02\u0E23\u0E30\u0E27\u0E34\u0E18\u0E35\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07", max: 15, maxLabel: "15 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "fs5", label: "5) \u0E1A\u0E38\u0E04\u0E25\u0E34\u0E01 \u0E25\u0E35\u0E25\u0E32 \u0E2D\u0E32\u0E23\u0E21\u0E13\u0E4C", max: 10, maxLabel: "10 \u0E04\u0E30\u0E41\u0E19\u0E19" }
      ];
    case "comp-5":
      return [
        { key: "ld1", label: "\u0E51) \u0E25\u0E31\u0E01\u0E29\u0E13\u0E30\u0E04\u0E27\u0E32\u0E21\u0E2A\u0E21\u0E1A\u0E39\u0E23\u0E13\u0E4C\u0E02\u0E2D\u0E07\u0E40\u0E2A\u0E49\u0E19 \u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E41\u0E2A\u0E07\u0E40\u0E07\u0E32", max: 30, maxLabel: "30 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "ld2", label: "\u0E52) \u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E20\u0E32\u0E1E / \u0E2D\u0E07\u0E04\u0E4C\u0E1B\u0E23\u0E30\u0E01\u0E2D\u0E1A", max: 20, maxLabel: "20 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "ld3", label: "\u0E53) \u0E04\u0E27\u0E32\u0E21\u0E04\u0E34\u0E14\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E2A\u0E23\u0E23\u0E04\u0E4C", max: 20, maxLabel: "20 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "ld4", label: "\u0E54) \u0E04\u0E27\u0E32\u0E21\u0E2A\u0E21\u0E1A\u0E39\u0E23\u0E13\u0E4C \u0E04\u0E27\u0E32\u0E21\u0E1B\u0E23\u0E30\u0E13\u0E35\u0E15\u0E02\u0E2D\u0E07\u0E0A\u0E34\u0E49\u0E19\u0E07\u0E32\u0E19", max: 20, maxLabel: "20 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "ld5", label: "\u0E55) \u0E04\u0E27\u0E32\u0E21\u0E2A\u0E2D\u0E14\u0E04\u0E25\u0E49\u0E2D\u0E07\u0E01\u0E31\u0E1A\u0E2B\u0E31\u0E27\u0E02\u0E49\u0E2D\u0E17\u0E35\u0E48\u0E01\u0E33\u0E2B\u0E19\u0E14", max: 10, maxLabel: "10 \u0E04\u0E30\u0E41\u0E19\u0E19" }
      ];
    case "comp-6":
      return [
        { key: "es1", label: "1) \u0E41\u0E15\u0E48\u0E07\u0E44\u0E14\u0E49\u0E04\u0E23\u0E1A\u0E15\u0E32\u0E21\u0E01\u0E33\u0E2B\u0E19\u0E14", max: 15, maxLabel: "\u0E51\u0E55 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "es2", label: "2) \u0E2D\u0E49\u0E32\u0E07\u0E2A\u0E38\u0E20\u0E32\u0E29\u0E34\u0E15\u0E17\u0E35\u0E48\u0E40\u0E0A\u0E37\u0E48\u0E2D\u0E21\u0E44\u0E14\u0E49\u0E15\u0E32\u0E21\u0E01\u0E0E \u0E41\u0E25\u0E30\u0E1A\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E21\u0E32\u0E44\u0E14\u0E49\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "es3", label: "3) \u0E43\u0E0A\u0E49\u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23\u0E41\u0E1A\u0E1A\u0E01\u0E23\u0E30\u0E17\u0E23\u0E27\u0E07\u0E28\u0E36\u0E01\u0E29\u0E32\u0E18\u0E34\u0E01\u0E32\u0E23", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "es4", label: "4) \u0E2D\u0E18\u0E34\u0E1A\u0E32\u0E22\u0E04\u0E27\u0E32\u0E21\u0E2A\u0E21\u0E01\u0E31\u0E1A\u0E01\u0E23\u0E30\u0E17\u0E39\u0E49\u0E17\u0E35\u0E48\u0E15\u0E31\u0E49\u0E07\u0E44\u0E27\u0E49", max: 30, maxLabel: "\u0E53\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "es5", label: "5) \u0E43\u0E0A\u0E49\u0E15\u0E31\u0E27\u0E2A\u0E30\u0E01\u0E14\u0E01\u0E32\u0E23\u0E31\u0E19\u0E15\u0E4C\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 (\u0E40\u0E02\u0E35\u0E22\u0E19\u0E1C\u0E34\u0E14\u0E0B\u0E4D\u0E49\u0E32\u0E43\u0E2B\u0E49\u0E19\u0E31\u0E1A\u0E40\u0E1B\u0E47\u0E19 \u0E51 \u0E04\u0E4D\u0E32)", max: 15, maxLabel: "\u0E51\u0E55 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "es6", label: "6) \u0E2A\u0E30\u0E2D\u0E32\u0E14\u0E44\u0E21\u0E48\u0E40\u0E1B\u0E23\u0E2D\u0E30\u0E40\u0E1B\u0E37\u0E49\u0E2D\u0E19", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" }
      ];
    case "comp-7":
      return [];
    case "comp-8":
      return [
        { key: "co1", label: "1) \u0E21\u0E32\u0E23\u0E22\u0E32\u0E17\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E15\u0E32\u0E21\u0E2B\u0E25\u0E31\u0E01\u0E28\u0E32\u0E2A\u0E19\u0E1E\u0E34\u0E18\u0E35", max: 10, maxLabel: "\u0E08\u0E33\u0E19\u0E27\u0E19 \u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "co2", label: "2) \u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E2D\u0E31\u0E01\u0E02\u0E23\u0E30", max: 20, maxLabel: "\u0E08\u0E33\u0E19\u0E27\u0E19 \u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "co3", label: "3) \u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E08\u0E31\u0E07\u0E2B\u0E27\u0E30 \u0E41\u0E25\u0E30\u0E27\u0E23\u0E23\u0E04\u0E15\u0E2D\u0E19", max: 15, maxLabel: "\u0E08\u0E33\u0E19\u0E27\u0E19 \u0E51\u0E55 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "co4", label: "4) \u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E17\u0E33\u0E19\u0E2D\u0E07 (\u0E18\u0E23\u0E23\u0E21\u0E27\u0E31\u0E15\u0E23)", max: 15, maxLabel: "\u0E08\u0E33\u0E19\u0E27\u0E19 \u0E51\u0E55 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "co5", label: "5) \u0E04\u0E27\u0E32\u0E21\u0E44\u0E1E\u0E40\u0E23\u0E32\u0E30\u0E02\u0E2D\u0E07\u0E19\u0E49\u0E33\u0E40\u0E2A\u0E35\u0E22\u0E07", max: 15, maxLabel: "\u0E08\u0E33\u0E19\u0E27\u0E19 \u0E51\u0E55 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "co6", label: "6) \u0E25\u0E33\u0E14\u0E31\u0E1A\u0E02\u0E31\u0E49\u0E19\u0E15\u0E2D\u0E19\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07", max: 15, maxLabel: "\u0E08\u0E33\u0E19\u0E27\u0E19 \u0E51\u0E55 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "co7", label: "7) \u0E04\u0E27\u0E32\u0E21\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E1E\u0E23\u0E35\u0E22\u0E07\u0E42\u0E14\u0E22\u0E23\u0E27\u0E21", max: 10, maxLabel: "\u0E08\u0E33\u0E19\u0E27\u0E19 \u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" }
      ];
    case "comp-9":
      return [
        { key: "ch1", label: "\u0E51) \u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E2D\u0E31\u0E01\u0E02\u0E23\u0E30", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "ch2", label: "\u0E52) \u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E08\u0E31\u0E07\u0E2B\u0E27\u0E30", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "ch3", label: "\u0E53) \u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E17\u0E33\u0E19\u0E2D\u0E07", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "ch4", label: "\u0E54) \u0E04\u0E27\u0E32\u0E21\u0E44\u0E1E\u0E40\u0E23\u0E32\u0E30\u0E02\u0E2D\u0E07\u0E19\u0E49\u0E33\u0E40\u0E2A\u0E35\u0E22\u0E07", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "ch5", label: "\u0E55) \u0E21\u0E32\u0E23\u0E22\u0E32\u0E17\u0E41\u0E25\u0E30\u0E17\u0E48\u0E32\u0E17\u0E32\u0E07", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "ch6", label: "\u0E56) \u0E04\u0E27\u0E32\u0E21\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E1E\u0E35\u0E22\u0E07\u0E42\u0E14\u0E22\u0E23\u0E27\u0E21", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" }
      ];
    case "comp-10":
      return [
        { key: "al1", label: "\u0E51) \u0E02\u0E31\u0E49\u0E19\u0E15\u0E2D\u0E19\u0E01\u0E23\u0E30\u0E1A\u0E27\u0E19\u0E01\u0E32\u0E23\u0E01\u0E32\u0E23\u0E17\u0E33\u0E07\u0E32\u0E19", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "al2", label: "\u0E52) \u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E42\u0E15\u0E4A\u0E30\u0E2B\u0E21\u0E39\u0E48\u0E15\u0E32\u0E21\u0E0A\u0E19\u0E34\u0E14\u0E17\u0E35\u0E48\u0E01\u0E33\u0E2B\u0E19\u0E14 \u0E41\u0E25\u0E30\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E27\u0E32\u0E07\u0E42\u0E15\u0E4A\u0E30\u0E2B\u0E21\u0E39\u0E48\u0E1A\u0E39\u0E0A\u0E32 \u0E08\u0E30\u0E15\u0E49\u0E2D\u0E07\u0E1B\u0E23\u0E30\u0E01\u0E2D\u0E1A\u0E44\u0E1B\u0E14\u0E49\u0E27\u0E22 \u0E1E\u0E23\u0E30\u0E1E\u0E38\u0E17\u0E18\u0E23\u0E39\u0E1B\u0E41\u0E08\u0E01\u0E31\u0E19 \u0E1E\u0E32\u0E19\u0E1E\u0E38\u0E48\u0E21 \u0E14\u0E2D\u0E01\u0E44\u0E21\u0E49\u0E2A\u0E14 \u0E40\u0E0A\u0E34\u0E07\u0E40\u0E17\u0E35\u0E22\u0E19 \u0E01\u0E23\u0E30\u0E16\u0E32\u0E07\u0E18\u0E39\u0E1B", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "al3", label: "\u0E53) \u0E04\u0E27\u0E32\u0E21\u0E1B\u0E23\u0E30\u0E13\u0E35\u0E15 \u0E2A\u0E27\u0E22\u0E07\u0E32\u0E21 \u0E02\u0E2D\u0E07\u0E40\u0E04\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E1B\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E15\u0E01\u0E41\u0E15\u0E48\u0E07\u0E41\u0E25\u0E30\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E14\u0E2D\u0E01\u0E44\u0E21\u0E49\u0E2A\u0E14", max: 30, maxLabel: "\u0E53\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "al4", label: "\u0E54) \u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E43\u0E19\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E42\u0E15\u0E4A\u0E30\u0E2B\u0E21\u0E39\u0E48\u0E1A\u0E39\u0E0A\u0E32\u0E15\u0E32\u0E21\u0E41\u0E1A\u0E1A\u0E18\u0E23\u0E23\u0E21\u0E40\u0E19\u0E35\u0E22\u0E21\u0E1E\u0E34\u0E18\u0E35\u0E01\u0E32\u0E23", max: 20, maxLabel: "\u0E52\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "al5", label: "\u0E55) \u0E04\u0E27\u0E32\u0E21\u0E04\u0E34\u0E14\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E2A\u0E23\u0E23\u0E04\u0E4C", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "al6", label: "\u0E56) \u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08\u0E17\u0E31\u0E19\u0E40\u0E27\u0E25\u0E32", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" },
        { key: "al7", label: "\u0E57) \u0E04\u0E27\u0E32\u0E21\u0E2A\u0E30\u0E2D\u0E32\u0E14\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22", max: 10, maxLabel: "\u0E51\u0E50 \u0E04\u0E30\u0E41\u0E19\u0E19" }
      ];
    default:
      return [];
  }
}
function buildInitialSchedules() {
  const map = {};
  APP_COMPETITIONS.forEach((comp, idx) => {
    comp.levels.forEach((lvl, lIdx) => {
      const startHour = 8 + idx % 4;
      const startMin = lIdx === 1 ? "30" : "00";
      const endHour = startHour + 1;
      map[`${comp.id}__${lvl}`] = {
        venue: `${EVENT_VENUE_TH} \u2014 \u0E2B\u0E49\u0E2D\u0E07\u0E17\u0E35\u0E48 ${idx + 1}.${lIdx + 1}`,
        dateLabel: EVENT_DATE_TH,
        timeRange: `${String(startHour).padStart(2, "0")}.${startMin} - ${String(endHour).padStart(2, "0")}.${startMin} \u0E19.`,
        notes: "\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19\u0E15\u0E31\u0E27\u0E01\u0E48\u0E2D\u0E19\u0E40\u0E27\u0E25\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19 30 \u0E19\u0E32\u0E17\u0E35"
      };
    });
  });
  return map;
}
function hashSecret(secret) {
  const salt = import_crypto.default.randomBytes(16).toString("hex");
  const hash = import_crypto.default.scryptSync(secret, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}
function verifySecret(secret, storedHash) {
  const parts = String(storedHash || "").split(":");
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  try {
    const derived = import_crypto.default.scryptSync(secret, salt, 64);
    const original = Buffer.from(originalHex, "hex");
    return derived.length === original.length && import_crypto.default.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}
function detectImageExtension(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 137 && buf[1] === 80 && buf[2] === 78 && buf[3] === 71) {
    return "png";
  }
  if (buf[0] === 255 && buf[1] === 216 && buf[2] === 255) {
    return "jpg";
  }
  const hdr = buf.subarray(0, 6).toString("ascii");
  if (hdr === "GIF87a" || hdr === "GIF89a") {
    return "gif";
  }
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return "webp";
  }
  return null;
}
function detectDocumentFileType(buf) {
  if (buf.length >= 5 && buf.subarray(0, Math.min(buf.length, 16)).includes("%PDF-")) {
    return { ext: "pdf", mime: "application/pdf" };
  }
  const imgExt = detectImageExtension(buf);
  if (!imgExt) return null;
  const mimeMap = {
    png: "image/png",
    jpg: "image/jpeg",
    gif: "image/gif",
    webp: "image/webp"
  };
  return { ext: imgExt, mime: mimeMap[imgExt] };
}
function getDefaultDocuments() {
  return {
    suthibat: {
      key: "suthibat",
      title: "1. \u0E2A\u0E39\u0E15\u0E34\u0E1A\u0E31\u0E15\u0E23",
      fileUrl: "",
      fileName: "",
      mimeType: "",
      fileSize: 0,
      updatedAt: "",
      visible: true
    },
    sitemap: {
      key: "sitemap",
      title: "2. \u0E41\u0E1C\u0E19\u0E1C\u0E31\u0E07\u0E08\u0E31\u0E14\u0E07\u0E32\u0E19",
      fileUrl: "",
      fileName: "",
      mimeType: "",
      fileSize: 0,
      updatedAt: "",
      visible: true
    },
    schedule: {
      key: "schedule",
      title: "3. \u0E01\u0E33\u0E2B\u0E19\u0E14\u0E01\u0E32\u0E23",
      fileUrl: "",
      fileName: "",
      mimeType: "",
      fileSize: 0,
      updatedAt: "",
      visible: true
    },
    orders: {
      key: "orders",
      title: "4. \u0E04\u0E33\u0E2A\u0E31\u0E48\u0E07",
      fileUrl: "",
      fileName: "",
      mimeType: "",
      fileSize: 0,
      updatedAt: "",
      visible: true
    },
    invitation: {
      key: "invitation",
      title: "5. \u0E2B\u0E19\u0E31\u0E07\u0E2A\u0E37\u0E2D\u0E40\u0E0A\u0E34\u0E0D",
      fileUrl: "",
      fileName: "",
      mimeType: "",
      fileSize: 0,
      updatedAt: "",
      visible: true
    },
    manual: {
      key: "manual",
      title: "6. \u0E04\u0E39\u0E48\u0E21\u0E37\u0E2D\u0E01\u0E32\u0E23\u0E43\u0E0A\u0E49\u0E23\u0E30\u0E1A\u0E1A",
      fileUrl: "",
      fileName: "",
      mimeType: "",
      fileSize: 0,
      updatedAt: "",
      visible: true
    }
  };
}
function mergeDocumentsMap(rawDocs) {
  const defaults = getDefaultDocuments();
  if (!rawDocs || typeof rawDocs !== "object" || Array.isArray(rawDocs)) {
    return defaults;
  }
  const src = rawDocs;
  for (const k of DOCUMENT_KEYS) {
    const item = src[k];
    if (item && typeof item === "object") {
      const fileUrl = typeof item.fileUrl === "string" ? item.fileUrl.trim() : "";
      defaults[k] = {
        key: k,
        title: defaults[k].title,
        fileUrl,
        fileName: typeof item.fileName === "string" ? item.fileName.trim() : "",
        mimeType: typeof item.mimeType === "string" ? item.mimeType.trim() : "",
        fileSize: Number.isFinite(Number(item.fileSize)) ? Math.max(0, Number(item.fileSize)) : 0,
        updatedAt: typeof item.updatedAt === "string" ? item.updatedAt.trim() : "",
        visible: typeof item.visible === "boolean" ? item.visible : true
      };
    }
  }
  return defaults;
}
var DEFAULT_NEWS_TICKER_TEXT = "\u0E02\u0E2D\u0E40\u0E0A\u0E34\u0E0D\u0E0A\u0E27\u0E19\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32\u0E43\u0E19\u0E40\u0E02\u0E15\u0E2D\u0E33\u0E40\u0E20\u0E2D\u0E28\u0E35\u0E02\u0E23\u0E20\u0E39\u0E21\u0E34 \u0E2A\u0E48\u0E07\u0E19\u0E31\u0E01\u0E40\u0E23\u0E35\u0E22\u0E19\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E17\u0E31\u0E01\u0E29\u0E30\u0E17\u0E32\u0E07\u0E1E\u0E23\u0E30\u0E1E\u0E38\u0E17\u0E18\u0E28\u0E32\u0E2A\u0E19\u0E32 \u0E40\u0E19\u0E37\u0E48\u0E2D\u0E07\u0E43\u0E19\u0E40\u0E17\u0E28\u0E01\u0E32\u0E25\u0E27\u0E31\u0E19\u0E21\u0E32\u0E06\u0E1A\u0E39\u0E0A\u0E32 \u0E04\u0E23\u0E31\u0E49\u0E07\u0E17\u0E35\u0E48 14 \u0E1B\u0E23\u0E30\u0E08\u0E33\u0E1B\u0E35 2570 \u0E13 \u0E27\u0E31\u0E14\u0E08\u0E2D\u0E21\u0E1E\u0E23\u0E30 \u2022 \u0E15\u0E34\u0E14\u0E15\u0E32\u0E21\u0E15\u0E32\u0E23\u0E32\u0E07\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19 \u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23 \u0E41\u0E25\u0E30\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E1C\u0E25\u0E04\u0E30\u0E41\u0E19\u0E19\u0E44\u0E14\u0E49\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E30\u0E1A\u0E1A\u0E19\u0E35\u0E49";
function getDefaultNewsTicker() {
  return {
    enabled: true,
    text: DEFAULT_NEWS_TICKER_TEXT
  };
}
function mergeNewsTicker(raw) {
  const def = getDefaultNewsTicker();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return def;
  }
  const obj = raw;
  const enabled = typeof obj.enabled === "boolean" ? obj.enabled : def.enabled;
  const rawText = typeof obj.text === "string" ? obj.text.replace(/\s+/g, " ").trim() : def.text;
  return {
    enabled,
    text: rawText.slice(0, 800)
  };
}
function createInitialAppStore() {
  const defaultHash = hashSecret("1234");
  const adminDefaultHash = hashSecret(process.env.ADMIN_PASSCODE || "admin258456");
  const criteriaMap = {};
  APP_COMPETITIONS.forEach((c) => {
    criteriaMap[c.id] = getDefaultAppCriteria(c.id);
  });
  return {
    adminCredentials: {
      username: "admin",
      passwordHash: adminDefaultHash,
      displayName: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A"
    },
    registrationOpen: true,
    newsTicker: getDefaultNewsTicker(),
    menuPermissions: {
      "student-card": true,
      "coach-card": true,
      "judge-card": true,
      "judge-cert": true,
      "school-cert": true,
      "school-results": true,
      results: true
    },
    backgrounds: {
      bannerBgUrl: "",
      cardLogoUrl: "",
      studentCardBgUrl: "",
      coachCardBgUrl: "",
      judgeCardBgUrl: "",
      certBgUrl: ""
    },
    documents: getDefaultDocuments(),
    schools: [
      {
        id: "sch-10112201",
        schoolCode: "10112201",
        passwordHash: defaultHash,
        name: "\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E2A\u0E38\u0E23\u0E34\u0E19\u0E17\u0E23\u0E4C\u0E18\u0E23\u0E23\u0E21\u0E27\u0E34\u0E17\u0E22\u0E32\u0E04\u0E21",
        director: "\u0E19\u0E32\u0E22\u0E2A\u0E21\u0E0A\u0E32\u0E22 \u0E43\u0E08\u0E14\u0E35\u0E21\u0E35\u0E18\u0E23\u0E23\u0E21",
        phone: "044-511-234"
      },
      {
        id: "sch-10112202",
        schoolCode: "10112202",
        passwordHash: defaultHash,
        name: "\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E28\u0E23\u0E35\u0E13\u0E23\u0E07\u0E04\u0E4C\u0E1E\u0E38\u0E17\u0E18\u0E2D\u0E38\u0E1B\u0E16\u0E31\u0E21\u0E20\u0E4C",
        director: "\u0E19\u0E32\u0E07\u0E2A\u0E32\u0E27\u0E27\u0E34\u0E20\u0E32\u0E14\u0E32 \u0E23\u0E31\u0E01\u0E2A\u0E07\u0E1A",
        phone: "044-512-890"
      },
      {
        id: "sch-10112203",
        schoolCode: "10112203",
        passwordHash: defaultHash,
        name: "\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E1B\u0E23\u0E32\u0E2A\u0E32\u0E17\u0E1B\u0E31\u0E0D\u0E0D\u0E32\u0E04\u0E38\u0E13",
        director: "\u0E19\u0E32\u0E22\u0E40\u0E01\u0E23\u0E35\u0E22\u0E07\u0E44\u0E01\u0E23 \u0E1A\u0E38\u0E0D\u0E0D\u0E32\u0E23\u0E31\u0E01\u0E29\u0E4C",
        phone: "044-513-456"
      }
    ],
    judges: [
      {
        id: "jdg-1",
        username: "judge1",
        passwordHash: defaultHash,
        name: "\u0E1E\u0E23\u0E30\u0E21\u0E2B\u0E32\u0E2A\u0E21\u0E1B\u0E2D\u0E07 \u0E1B\u0E31\u0E0D\u0E0D\u0E32\u0E18\u0E42\u0E23",
        position: "\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19",
        competitionId: "comp-1",
        level: "\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.4-\u0E1B.6)",
        photoUrl: ""
      },
      {
        id: "jdg-2",
        username: "judge2",
        passwordHash: defaultHash,
        name: "\u0E14\u0E23.\u0E01\u0E31\u0E0D\u0E0D\u0E32\u0E13\u0E35 \u0E2A\u0E38\u0E19\u0E17\u0E23\u0E18\u0E23\u0E23\u0E21",
        position: "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19",
        competitionId: "comp-1",
        level: "\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.4-\u0E1B.6)",
        photoUrl: ""
      },
      {
        id: "jdg-3",
        username: "judge3",
        passwordHash: defaultHash,
        name: "\u0E2D\u0E32\u0E08\u0E32\u0E23\u0E22\u0E4C\u0E18\u0E19\u0E27\u0E31\u0E12\u0E19\u0E4C \u0E28\u0E23\u0E35\u0E2A\u0E27\u0E31\u0E2A\u0E14\u0E34\u0E4C",
        position: "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19",
        competitionId: "comp-1",
        level: "\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.4-\u0E1B.6)",
        photoUrl: ""
      },
      {
        id: "jdg-4",
        username: "judge4",
        passwordHash: defaultHash,
        name: "\u0E19\u0E32\u0E07\u0E2A\u0E32\u0E27\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E0A\u0E19\u0E01 \u0E27\u0E23\u0E23\u0E13\u0E28\u0E34\u0E25\u0E1B\u0E4C",
        position: "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19",
        competitionId: "comp-1",
        level: "\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.4-\u0E1B.6)",
        photoUrl: ""
      },
      {
        id: "jdg-5",
        username: "judge5",
        passwordHash: defaultHash,
        name: "\u0E04\u0E23\u0E39\u0E2A\u0E38\u0E23\u0E28\u0E31\u0E01\u0E14\u0E34\u0E4C \u0E40\u0E2A\u0E35\u0E22\u0E07\u0E44\u0E1E\u0E40\u0E23\u0E32\u0E30",
        position: "\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19",
        competitionId: "comp-3",
        level: "\u0E21\u0E31\u0E18\u0E22\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E15\u0E49\u0E19 (\u0E21.1-\u0E21.3)",
        photoUrl: ""
      }
    ],
    schedules: buildInitialSchedules(),
    registrations: [
      {
        id: "reg-1",
        schoolId: "sch-10112201",
        competitionId: "comp-1",
        level: "\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.4-\u0E1B.6)",
        students: [{ name: "\u0E14.\u0E0A.\u0E1B\u0E27\u0E23\u0E34\u0E28\u0E23\u0E4C \u0E40\u0E08\u0E23\u0E34\u0E0D\u0E2A\u0E38\u0E02", photoUrl: "" }],
        coaches: [{ name: "\u0E19\u0E32\u0E22\u0E2D\u0E14\u0E34\u0E28\u0E23 \u0E21\u0E35\u0E40\u0E21\u0E15\u0E15\u0E32", photoUrl: "" }],
        qualifyingSong: "",
        finalSong: ""
      },
      {
        id: "reg-2",
        schoolId: "sch-10112202",
        competitionId: "comp-1",
        level: "\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.4-\u0E1B.6)",
        students: [{ name: "\u0E14.\u0E0D.\u0E13\u0E31\u0E10\u0E19\u0E34\u0E0A\u0E32 \u0E07\u0E32\u0E21\u0E2A\u0E07\u0E48\u0E32", photoUrl: "" }],
        coaches: [{ name: "\u0E19\u0E32\u0E07\u0E19\u0E20\u0E32\u0E20\u0E23\u0E13\u0E4C \u0E2A\u0E2D\u0E19\u0E14\u0E35", photoUrl: "" }],
        qualifyingSong: "",
        finalSong: ""
      },
      {
        id: "reg-3",
        schoolId: "sch-10112203",
        competitionId: "comp-1",
        level: "\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.4-\u0E1B.6)",
        students: [{ name: "\u0E14.\u0E0A.\u0E01\u0E34\u0E15\u0E15\u0E34\u0E20\u0E1E \u0E1E\u0E31\u0E12\u0E19\u0E18\u0E23\u0E23\u0E21", photoUrl: "" }],
        coaches: [{ name: "\u0E19\u0E32\u0E22\u0E27\u0E31\u0E12\u0E19\u0E32 \u0E41\u0E2A\u0E07\u0E18\u0E23\u0E23\u0E21", photoUrl: "" }],
        qualifyingSong: "",
        finalSong: ""
      },
      {
        id: "reg-4",
        schoolId: "sch-10112201",
        competitionId: "comp-3",
        level: "\u0E21\u0E31\u0E18\u0E22\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E15\u0E49\u0E19 (\u0E21.1-\u0E21.3)",
        students: [{ name: "\u0E14.\u0E0A.\u0E18\u0E35\u0E23\u0E20\u0E31\u0E17\u0E23 \u0E02\u0E31\u0E1A\u0E02\u0E32\u0E19", photoUrl: "" }],
        coaches: [{ name: "\u0E04\u0E23\u0E39\u0E2A\u0E38\u0E40\u0E21\u0E18 \u0E14\u0E19\u0E15\u0E23\u0E35\u0E44\u0E17\u0E22", photoUrl: "" }],
        qualifyingSong: "\u0E27\u0E2D\u0E19\u0E25\u0E21\u0E1D\u0E32\u0E01\u0E02\u0E48\u0E32\u0E27 (\u0E40\u0E1E\u0E25\u0E07\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21)",
        finalSong: "\u0E08\u0E14\u0E2B\u0E21\u0E32\u0E22\u0E08\u0E32\u0E01\u0E41\u0E19\u0E27\u0E2B\u0E19\u0E49\u0E32 / \u0E19\u0E49\u0E33\u0E15\u0E32\u0E41\u0E21\u0E48"
      },
      {
        id: "reg-5",
        schoolId: "sch-10112201",
        competitionId: "comp-7",
        level: "\u0E21\u0E31\u0E18\u0E22\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E21.4-\u0E21.6)",
        students: [
          { name: "\u0E19\u0E32\u0E22\u0E20\u0E39\u0E21\u0E34\u0E1E\u0E31\u0E12\u0E19\u0E4C \u0E43\u0E1D\u0E48\u0E23\u0E39\u0E49", photoUrl: "" },
          { name: "\u0E19\u0E32\u0E07\u0E2A\u0E32\u0E27\u0E2D\u0E32\u0E23\u0E22\u0E32 \u0E1B\u0E31\u0E0D\u0E0D\u0E32\u0E14\u0E35", photoUrl: "" }
        ],
        coaches: [{ name: "\u0E19\u0E32\u0E07\u0E2A\u0E21\u0E24\u0E14\u0E35 \u0E27\u0E34\u0E0A\u0E32\u0E01\u0E32\u0E23", photoUrl: "" }],
        qualifyingSong: "",
        finalSong: ""
      },
      {
        id: "reg-6",
        schoolId: "sch-10112202",
        competitionId: "comp-10",
        level: "\u0E44\u0E21\u0E48\u0E08\u0E33\u0E01\u0E31\u0E14\u0E23\u0E30\u0E14\u0E31\u0E1A",
        students: Array.from({ length: 10 }, (_, i) => ({
          name: `\u0E19\u0E31\u0E01\u0E40\u0E23\u0E35\u0E22\u0E19\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01\u0E42\u0E15\u0E4A\u0E30\u0E2B\u0E21\u0E39\u0E48\u0E17\u0E35\u0E48 ${i + 1}`,
          photoUrl: ""
        })),
        coaches: [
          { name: "\u0E19\u0E32\u0E22\u0E1B\u0E23\u0E30\u0E40\u0E2A\u0E23\u0E34\u0E10 \u0E28\u0E34\u0E25\u0E1B\u0E4C\u0E44\u0E17\u0E22", photoUrl: "" },
          { name: "\u0E19\u0E32\u0E07\u0E2A\u0E32\u0E27\u0E14\u0E27\u0E07\u0E43\u0E08 \u0E1E\u0E38\u0E17\u0E18\u0E28\u0E34\u0E25\u0E1B\u0E4C", photoUrl: "" }
        ],
        qualifyingSong: "",
        finalSong: ""
      }
    ],
    scores: {
      "reg-1": { "jdg-1": 92, "jdg-2": 90, "jdg-3": 89, "jdg-4": 93 },
      "reg-2": { "jdg-1": 95, "jdg-2": 94, "jdg-3": 96, "jdg-4": 95 }
    },
    scoreCriteriaDetails: {},
    roundScores: {},
    roundScoreCriteriaDetails: {},
    checkIns: {},
    evalMeta: {
      "comp-1__\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.4-\u0E1B.6)": { status: "completed", approved: true },
      "comp-3__\u0E21\u0E31\u0E18\u0E22\u0E21\u0E28\u0E36\u0E01\u0E29\u0E32\u0E15\u0E2D\u0E19\u0E15\u0E49\u0E19 (\u0E21.1-\u0E21.3)": { status: "judging", approved: false }
    },
    absentRegs: {},
    recusedJudges: {},
    customCriteriaByComp: criteriaMap,
    managers: [],
    registrars: []
  };
}
function writeAtomicJson(filePath, data) {
  const tmpFile = `${filePath}.${import_crypto.default.randomUUID()}.tmp`;
  import_fs.default.writeFileSync(tmpFile, JSON.stringify(data, null, 2), "utf-8");
  import_fs.default.renameSync(tmpFile, filePath);
}
function readJsonSafe(filePath, fallback) {
  if (!import_fs.default.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(import_fs.default.readFileSync(filePath, "utf-8"));
  } catch {
    return fallback;
  }
}
function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  cookieHeader.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx === -1) return;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  });
  return out;
}
function createAppStoreRouter(options) {
  const { dataDir, uploadsDir, sessionSecret } = options;
  const storeDir = import_path.default.resolve(dataDir, "store");
  import_fs.default.mkdirSync(storeDir, { recursive: true });
  import_fs.default.mkdirSync(uploadsDir, { recursive: true });
  for (const cat of UPLOAD_CATEGORIES) {
    import_fs.default.mkdirSync(import_path.default.resolve(uploadsDir, cat), { recursive: true });
  }
  const storeFiles = {
    system: import_path.default.resolve(storeDir, "system.json"),
    schools: import_path.default.resolve(storeDir, "schools.json"),
    judges: import_path.default.resolve(storeDir, "judges.json"),
    managers: import_path.default.resolve(storeDir, "managers.json"),
    registrars: import_path.default.resolve(storeDir, "registrars.json"),
    schedules: import_path.default.resolve(storeDir, "schedules.json"),
    registrations: import_path.default.resolve(storeDir, "registrations.json"),
    scores: import_path.default.resolve(storeDir, "scores.json"),
    criteria: import_path.default.resolve(storeDir, "criteria.json")
  };
  function saveStore(state) {
    writeAtomicJson(storeFiles.system, {
      adminCredentials: state.adminCredentials,
      registrationOpen: state.registrationOpen,
      newsTicker: state.newsTicker,
      menuPermissions: state.menuPermissions,
      backgrounds: state.backgrounds,
      documents: state.documents
    });
    writeAtomicJson(storeFiles.schools, state.schools);
    writeAtomicJson(storeFiles.judges, state.judges);
    writeAtomicJson(storeFiles.managers, state.managers);
    writeAtomicJson(storeFiles.registrars, state.registrars);
    writeAtomicJson(storeFiles.schedules, state.schedules);
    writeAtomicJson(storeFiles.registrations, state.registrations);
    writeAtomicJson(storeFiles.scores, {
      scores: state.scores,
      scoreCriteriaDetails: state.scoreCriteriaDetails,
      roundScores: state.roundScores,
      roundScoreCriteriaDetails: state.roundScoreCriteriaDetails,
      checkIns: state.checkIns,
      evalMeta: state.evalMeta,
      absentRegs: state.absentRegs,
      recusedJudges: state.recusedJudges
    });
    writeAtomicJson(storeFiles.criteria, state.customCriteriaByComp);
  }
  function loadStore() {
    if (!import_fs.default.existsSync(storeFiles.system)) {
      const initial = createInitialAppStore();
      saveStore(initial);
      return initial;
    }
    const defaults = createInitialAppStore();
    const sys = readJsonSafe(storeFiles.system, {});
    const schools = readJsonSafe(storeFiles.schools, defaults.schools);
    const judges = readJsonSafe(storeFiles.judges, defaults.judges);
    const managers = readJsonSafe(storeFiles.managers, defaults.managers);
    const registrars = readJsonSafe(storeFiles.registrars, defaults.registrars);
    const schedules = readJsonSafe(storeFiles.schedules, {});
    const registrations = readJsonSafe(storeFiles.registrations, defaults.registrations);
    const scoreBundle = readJsonSafe(storeFiles.scores, {});
    const criteria = readJsonSafe(storeFiles.criteria, defaults.customCriteriaByComp);
    return {
      adminCredentials: sys.adminCredentials || defaults.adminCredentials,
      registrationOpen: typeof sys.registrationOpen === "boolean" ? sys.registrationOpen : true,
      newsTicker: mergeNewsTicker(sys.newsTicker),
      menuPermissions: { ...defaults.menuPermissions, ...sys.menuPermissions || {} },
      backgrounds: { ...defaults.backgrounds, ...sys.backgrounds || {} },
      documents: mergeDocumentsMap(sys.documents),
      schools: Array.isArray(schools) ? schools : defaults.schools,
      judges: Array.isArray(judges) ? judges : defaults.judges,
      managers: Array.isArray(managers) ? managers : defaults.managers,
      registrars: Array.isArray(registrars) ? registrars : defaults.registrars,
      schedules: { ...defaults.schedules, ...schedules || {} },
      registrations: Array.isArray(registrations) ? registrations : defaults.registrations,
      scores: scoreBundle.scores || {},
      scoreCriteriaDetails: scoreBundle.scoreCriteriaDetails || {},
      roundScores: scoreBundle.roundScores || {},
      roundScoreCriteriaDetails: scoreBundle.roundScoreCriteriaDetails || {},
      checkIns: scoreBundle.checkIns || {},
      evalMeta: scoreBundle.evalMeta || {},
      absentRegs: scoreBundle.absentRegs || {},
      recusedJudges: scoreBundle.recusedJudges || {},
      customCriteriaByComp: criteria && Object.keys(criteria).length > 0 ? criteria : defaults.customCriteriaByComp
    };
  }
  let appState = loadStore();
  const SESSION_TTL_SEC = 60 * 60 * 12;
  function signAppToken(sessionUser) {
    const payload = { user: sessionUser, exp: Date.now() + SESSION_TTL_SEC * 1e3 };
    const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
    const sig = import_crypto.default.createHmac("sha256", sessionSecret).update(`app:${encoded}`).digest("base64url");
    return `${encoded}.${sig}`;
  }
  function verifyAppToken(token) {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig) return null;
    const expected = import_crypto.default.createHmac("sha256", sessionSecret).update(`app:${encoded}`).digest("base64url");
    const sigBuf = Buffer.from(sig, "utf-8");
    const expBuf = Buffer.from(expected, "utf-8");
    if (sigBuf.length !== expBuf.length || !import_crypto.default.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    try {
      const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8"));
      if (!parsed.exp || parsed.exp < Date.now()) return null;
      return parsed.user;
    } catch {
      return null;
    }
  }
  function isHttpsRequest(req) {
    const proto = String(req.headers["x-forwarded-proto"] || "").toLowerCase();
    return Boolean(req.secure || proto.includes("https") || req.headers["x-forwarded-ssl"] === "on");
  }
  function buildCookieSameSite(req) {
    const isHttps = isHttpsRequest(req);
    const secFetchSite = String(req.headers["sec-fetch-site"] || "").toLowerCase();
    if (isHttps && secFetchSite === "cross-site") {
      return "SameSite=None; Secure; Partitioned";
    }
    return isHttps ? "SameSite=Lax; Secure" : "SameSite=Lax";
  }
  function setSessionCookie(req, res, token) {
    const attrs = [
      `${COOKIE_NAME}=${encodeURIComponent(token)}`,
      "Path=/",
      "HttpOnly",
      buildCookieSameSite(req)
    ];
    res.setHeader("Set-Cookie", attrs.join("; "));
  }
  function clearSessionCookie(req, res) {
    const attrs = [
      `${COOKIE_NAME}=`,
      "Path=/",
      "HttpOnly",
      "Max-Age=0",
      buildCookieSameSite(req)
    ];
    res.setHeader("Set-Cookie", attrs.join("; "));
  }
  function getSessionFromReq(req, isMutation) {
    const guest = {
      role: "guest",
      userId: null,
      displayName: "\u0E1C\u0E39\u0E49\u0E40\u0E22\u0E35\u0E48\u0E22\u0E21\u0E0A\u0E21\u0E17\u0E31\u0E48\u0E27\u0E44\u0E1B",
      schoolId: null,
      judgeId: null
    };
    const candidates = [];
    const xAppToken = typeof req.headers["x-app-token"] === "string" ? req.headers["x-app-token"].trim() : "";
    if (xAppToken) {
      candidates.push(xAppToken);
    }
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const bearer = authHeader.slice(7).trim();
      if (bearer && !candidates.includes(bearer)) {
        candidates.push(bearer);
      }
    }
    const cookies = parseCookies(req.headers.cookie);
    const cookieToken = cookies[COOKIE_NAME] || "";
    if (cookieToken && (!isMutation || req.headers["x-requested-with"] === "XMLHttpRequest")) {
      if (!candidates.includes(cookieToken)) {
        candidates.push(cookieToken);
      }
    }
    let verified = null;
    for (const cand of candidates) {
      const parsed = verifyAppToken(cand);
      if (parsed) {
        verified = parsed;
        break;
      }
    }
    if (!verified) return guest;
    if (verified.role === "school") {
      const found = appState.schools.find((s) => s.id === verified.schoolId);
      if (!found) return guest;
      return { ...verified, displayName: found.name };
    }
    if (verified.role === "judge") {
      const found = appState.judges.find((j) => j.id === verified.judgeId);
      if (!found) return guest;
      return { ...verified, displayName: found.name };
    }
    if (verified.role === "manager") {
      const found = appState.managers.find((m) => m.id === verified.userId);
      if (!found) return guest;
      return { ...verified, displayName: found.name };
    }
    if (verified.role === "registrar") {
      const found = appState.registrars.find((r) => r.id === verified.userId);
      if (!found) return guest;
      return { ...verified, displayName: found.name };
    }
    if (verified.role === "admin") {
      return { ...verified, displayName: appState.adminCredentials.displayName };
    }
    return guest;
  }
  function normalizeCategory(raw) {
    const val = String(raw || "").trim().toLowerCase();
    return UPLOAD_CATEGORIES.includes(val) ? val : "students";
  }
  function isSafeUploadUrl(url) {
    return /^\/uploads\/(?:(?:students|coaches|judges|backgrounds)\/)?[a-zA-Z0-9_\-]+\.(png|jpg|jpeg|gif|webp)$/i.test(url.trim());
  }
  function saveImageToUploadFolder(dataUrl, category, prefix) {
    const trimmed = String(dataUrl || "").trim();
    if (!trimmed) return "";
    if (isSafeUploadUrl(trimmed)) return trimmed;
    const match = trimmed.match(/^data:image\/(png|jpeg|jpg|gif|webp);base64,([A-Za-z0-9+/=]+)$/i);
    if (!match) return "";
    const buffer = Buffer.from(match[2], "base64");
    if (!buffer.length || buffer.length > 6 * 1024 * 1024) {
      return "";
    }
    const detectedExt = detectImageExtension(buffer);
    if (!detectedExt) return "";
    const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, "") || "img";
    const filename = `${safePrefix}_${import_crypto.default.randomBytes(8).toString("hex")}.${detectedExt}`;
    const catDir = import_path.default.resolve(uploadsDir, category);
    import_fs.default.mkdirSync(catDir, { recursive: true });
    const targetPath = import_path.default.resolve(catDir, filename);
    if (!targetPath.startsWith(catDir + import_path.default.sep)) return "";
    import_fs.default.writeFileSync(targetPath, buffer);
    return `/uploads/${category}/${filename}`;
  }
  function saveDocumentToUploadFolder(dataUrl, key) {
    const trimmed = String(dataUrl || "").trim();
    const match = trimmed.match(/^data:(?:application\/(?:pdf|x-pdf|octet-stream)|image\/(?:png|jpeg|jpg|gif|webp))?;base64,([A-Za-z0-9+/=]+)$/i);
    if (!match) return null;
    const buffer = Buffer.from(match[1], "base64");
    if (!buffer.length || buffer.length > 15 * 1024 * 1024) {
      return null;
    }
    const detected = detectDocumentFileType(buffer);
    if (!detected) return null;
    const filename = `doc_${key}_${import_crypto.default.randomBytes(8).toString("hex")}.${detected.ext}`;
    const docsDir = import_path.default.resolve(uploadsDir, "documents");
    import_fs.default.mkdirSync(docsDir, { recursive: true });
    const targetPath = import_path.default.resolve(docsDir, filename);
    if (!targetPath.startsWith(docsDir + import_path.default.sep)) return null;
    import_fs.default.writeFileSync(targetPath, buffer);
    return {
      fileUrl: `/uploads/documents/${filename}`,
      mimeType: detected.mime,
      ext: detected.ext,
      fileSize: buffer.length
    };
  }
  function sanitizeDownloadFilename(rawName, fallbackBase, ext) {
    const cleaned = import_path.default.basename(String(rawName || "")).replace(/[\r\n"\\/:*?<>|]+/g, "_").trim();
    const base = cleaned || fallbackBase;
    const expectedExt = `.${ext.toLowerCase()}`;
    return base.toLowerCase().endsWith(expectedExt) ? base : `${base}${expectedExt}`;
  }
  function deleteUploadIfUnused(url) {
    const trimmed = String(url || "").trim();
    const match = trimmed.match(/^\/uploads\/(?:(students|coaches|judges|backgrounds|documents)\/)?([a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp|pdf))$/i);
    if (!match) return;
    const serialized = JSON.stringify({
      backgrounds: appState.backgrounds,
      documents: appState.documents,
      judges: appState.judges.map((j) => j.photoUrl),
      registrations: appState.registrations.map((r) => ({
        s: r.students.map((st) => st.photoUrl),
        c: r.coaches.map((co) => co.photoUrl)
      }))
    });
    if (serialized.includes(trimmed)) return;
    const sub = match[1] ? match[1].toLowerCase() : "";
    const target = sub ? import_path.default.resolve(uploadsDir, sub, import_path.default.basename(match[2])) : import_path.default.resolve(uploadsDir, import_path.default.basename(match[2]));
    if (!target.startsWith(uploadsDir + import_path.default.sep)) return;
    if (import_fs.default.existsSync(target) && import_fs.default.statSync(target).isFile()) {
      try {
        import_fs.default.unlinkSync(target);
      } catch {
      }
    }
  }
  function getStorageStats() {
    const categories = {};
    let totalUploadFiles = 0;
    let totalUploadBytes = 0;
    for (const cat of UPLOAD_CATEGORIES) {
      const dir = import_path.default.resolve(uploadsDir, cat);
      let files = 0;
      let bytes = 0;
      if (import_fs.default.existsSync(dir)) {
        for (const name of import_fs.default.readdirSync(dir)) {
          const full = import_path.default.resolve(dir, name);
          if (import_fs.default.statSync(full).isFile()) {
            files += 1;
            bytes += import_fs.default.statSync(full).size;
          }
        }
      }
      categories[cat] = { files, bytes };
      totalUploadFiles += files;
      totalUploadBytes += bytes;
    }
    return {
      totalUploadFiles,
      totalUploadBytes,
      categories,
      collections: {
        schools: appState.schools.length,
        judges: appState.judges.length,
        managers: appState.managers.length,
        registrars: appState.registrars.length,
        registrations: appState.registrations.length,
        schedules: Object.keys(appState.schedules).length,
        scores: Object.keys(appState.scores).length
      }
    };
  }
  function buildClientState(sessionUser) {
    const isAdmin = sessionUser.role === "admin";
    const visibleDocuments = Object.fromEntries(
      DOCUMENT_KEYS.map((k) => {
        const item = appState.documents[k];
        if (!isAdmin && item && item.visible === false) {
          return [
            k,
            {
              key: k,
              title: item.title,
              fileUrl: "",
              fileName: "",
              mimeType: "",
              fileSize: 0,
              updatedAt: "",
              visible: false
            }
          ];
        }
        return [k, item];
      })
    );
    return {
      authSession: sessionUser,
      adminCredentials: {
        username: isAdmin ? appState.adminCredentials.username : "",
        password: "",
        displayName: appState.adminCredentials.displayName
      },
      registrationOpen: appState.registrationOpen,
      newsTicker: mergeNewsTicker(appState.newsTicker),
      menuPermissions: appState.menuPermissions,
      backgrounds: appState.backgrounds,
      documents: visibleDocuments,
      schools: appState.schools.map((s) => ({
        id: s.id,
        schoolCode: s.schoolCode,
        password: "",
        name: s.name,
        director: s.director,
        phone: s.phone
      })),
      judges: appState.judges.map((j) => ({
        id: j.id,
        username: j.username,
        password: "",
        name: j.name,
        position: j.position,
        competitionId: j.competitionId,
        level: j.level,
        photoUrl: j.photoUrl,
        schoolId: j.schoolId || ""
      })),
      managers: isAdmin ? appState.managers.map((m) => ({
        id: m.id,
        username: m.username,
        password: "",
        name: m.name,
        phone: m.phone
      })) : [],
      registrars: isAdmin ? appState.registrars.map((r) => ({
        id: r.id,
        username: r.username,
        password: "",
        name: r.name,
        phone: r.phone
      })) : [],
      schedules: appState.schedules,
      registrations: appState.registrations,
      scores: appState.scores,
      scoreCriteriaDetails: appState.scoreCriteriaDetails,
      roundScores: appState.roundScores,
      roundScoreCriteriaDetails: appState.roundScoreCriteriaDetails,
      checkIns: appState.checkIns,
      evalMeta: appState.evalMeta,
      absentRegs: appState.absentRegs,
      recusedJudges: appState.recusedJudges,
      customCriteriaByComp: appState.customCriteriaByComp,
      storageStats: isAdmin ? getStorageStats() : null
    };
  }
  function collectRegImages(reg) {
    const list = [];
    reg.students.forEach((s) => {
      if (s.photoUrl) list.push(s.photoUrl);
    });
    reg.coaches.forEach((c) => {
      if (c.photoUrl) list.push(c.photoUrl);
    });
    return list;
  }
  const router = import_express.default.Router();
  router.get("/bootstrap", (req, res) => {
    const sessionUser = getSessionFromReq(req, false);
    if (sessionUser.role !== "guest") {
      const refreshedToken = signAppToken(sessionUser);
      setSessionCookie(req, res, refreshedToken);
      res.json({ ok: true, token: refreshedToken, state: buildClientState(sessionUser) });
      return;
    }
    res.json({ ok: true, state: buildClientState(sessionUser) });
  });
  router.post("/login", (req, res) => {
    const tab = String(req.body?.loginTab || "school");
    const username = String(req.body?.username || "").trim();
    const password = String(req.body?.password || "").trim();
    if (!username || !password) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E41\u0E25\u0E30\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A\u0E16\u0E49\u0E27\u0E19" });
      return;
    }
    if (tab === "admin") {
      if (username === appState.adminCredentials.username && verifySecret(password, appState.adminCredentials.passwordHash)) {
        const user = {
          role: "admin",
          userId: "admin-01",
          displayName: appState.adminCredentials.displayName,
          schoolId: null,
          judgeId: null
        };
        const token = signAppToken(user);
        setSessionCookie(req, res, token);
        res.json({
          ok: true,
          token,
          message: `\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 (${user.displayName})`,
          state: buildClientState(user)
        });
        return;
      }
      res.status(401).json({ ok: false, error: "\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    if (tab === "school") {
      const found = appState.schools.find(
        (s) => s.schoolCode.trim() === username && verifySecret(password, s.passwordHash)
      );
      if (found) {
        const user = {
          role: "school",
          userId: found.id,
          displayName: found.name,
          schoolId: found.id,
          judgeId: null
        };
        const token = signAppToken(user);
        setSessionCookie(req, res, token);
        res.json({
          ok: true,
          token,
          message: `\u0E22\u0E34\u0E19\u0E14\u0E35\u0E15\u0E49\u0E2D\u0E19\u0E23\u0E31\u0E1A ${found.name}`,
          state: buildClientState(user)
        });
        return;
      }
      res.status(401).json({ ok: false, error: "\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07" });
      return;
    }
    if (tab === "judge") {
      const foundJudge = appState.judges.find(
        (j) => j.username.trim() === username && verifySecret(password, j.passwordHash)
      );
      if (foundJudge) {
        const user = {
          role: "judge",
          userId: foundJudge.id,
          displayName: foundJudge.name,
          schoolId: null,
          judgeId: foundJudge.id
        };
        const token = signAppToken(user);
        setSessionCookie(req, res, token);
        res.json({
          ok: true,
          token,
          message: `\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19: ${foundJudge.name}`,
          state: buildClientState(user)
        });
        return;
      }
      res.status(401).json({ ok: false, error: "Username \u0E2B\u0E23\u0E37\u0E2D Password \u0E02\u0E2D\u0E07\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    if (tab === "manager") {
      const foundManager = appState.managers.find(
        (m) => m.username.trim() === username && verifySecret(password, m.passwordHash)
      );
      if (foundManager) {
        const user = {
          role: "manager",
          userId: foundManager.id,
          displayName: foundManager.name,
          schoolId: null,
          judgeId: null
        };
        const token = signAppToken(user);
        setSessionCookie(req, res, token);
        res.json({
          ok: true,
          token,
          message: `\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19: ${foundManager.name}`,
          state: buildClientState(user)
        });
        return;
      }
      res.status(401).json({ ok: false, error: "\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    if (tab === "registrar") {
      const foundRegistrar = appState.registrars.find(
        (r) => r.username.trim() === username && verifySecret(password, r.passwordHash)
      );
      if (foundRegistrar) {
        const user = {
          role: "registrar",
          userId: foundRegistrar.id,
          displayName: foundRegistrar.name,
          schoolId: null,
          judgeId: null
        };
        const token = signAppToken(user);
        setSessionCookie(req, res, token);
        res.json({
          ok: true,
          token,
          message: `\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19: ${foundRegistrar.name}`,
          state: buildClientState(user)
        });
        return;
      }
      res.status(401).json({ ok: false, error: "\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    res.status(400).json({ ok: false, error: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E01\u0E32\u0E23\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
  });
  router.post("/signup", (req, res) => {
    const schoolCode = String(req.body?.schoolCode || "").trim();
    const name = String(req.body?.name || "").trim();
    const director = String(req.body?.director || "").trim();
    const phone = String(req.body?.phone || "").trim() || "-";
    const password = String(req.body?.password || "").trim();
    if (!schoolCode || !name || !director || !password) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A\u0E16\u0E49\u0E27\u0E19" });
      return;
    }
    if (password.length < 4) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
      return;
    }
    if (appState.schools.some((s) => s.schoolCode.trim() === schoolCode)) {
      res.status(409).json({ ok: false, error: "\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32\u0E19\u0E35\u0E49\u0E21\u0E35\u0E43\u0E19\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27 (\u0E08\u0E33\u0E01\u0E31\u0E14\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E25\u0E30 \u0E51 User)" });
      return;
    }
    const safeSlug = schoolCode.replace(/[^a-zA-Z0-9_-]/g, "") || import_crypto.default.randomBytes(3).toString("hex");
    const created = {
      id: `sch-${safeSlug}-${Date.now()}`,
      schoolCode,
      passwordHash: hashSecret(password),
      name,
      director,
      phone
    };
    appState.schools.push(created);
    saveStore(appState);
    const user = {
      role: "school",
      userId: created.id,
      displayName: created.name,
      schoolId: created.id,
      judgeId: null
    };
    const token = signAppToken(user);
    setSessionCookie(req, res, token);
    res.status(201).json({
      ok: true,
      token,
      message: `\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19 "${created.name}" \u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 \u0E41\u0E25\u0E30\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27`,
      state: buildClientState(user)
    });
  });
  router.post("/logout", (req, res) => {
    clearSessionCookie(req, res);
    const guest = {
      role: "guest",
      userId: null,
      displayName: "\u0E1C\u0E39\u0E49\u0E40\u0E22\u0E35\u0E48\u0E22\u0E21\u0E0A\u0E21\u0E17\u0E31\u0E48\u0E27\u0E44\u0E1B",
      schoolId: null,
      judgeId: null
    };
    res.json({ ok: true, message: "\u0E2D\u0E2D\u0E01\u0E08\u0E32\u0E01\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(guest) });
  });
  router.post("/upload-image", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role === "guest") {
      res.status(403).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E01\u0E48\u0E2D\u0E19\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E" });
      return;
    }
    const category = normalizeCategory(req.body?.category);
    if (category === "backgrounds" && user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E20\u0E32\u0E1E\u0E1E\u0E37\u0E49\u0E19\u0E2B\u0E25\u0E31\u0E07\u0E44\u0E14\u0E49" });
      return;
    }
    if (category === "judges" && user.role !== "admin" && user.role !== "judge") {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E20\u0E32\u0E1E\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    if ((category === "students" || category === "coaches") && user.role !== "admin" && user.role !== "manager" && user.role !== "registrar" && user.role !== "school") {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E20\u0E32\u0E1E\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2B\u0E23\u0E37\u0E2D\u0E04\u0E23\u0E39\u0E1C\u0E39\u0E49\u0E1D\u0E36\u0E01\u0E2A\u0E2D\u0E19" });
      return;
    }
    const prefixMap = {
      students: "stu",
      coaches: "coach",
      judges: "jdg",
      backgrounds: "bg",
      documents: "doc"
    };
    const savedUrl = saveImageToUploadFolder(String(req.body?.dataUrl || ""), category, prefixMap[category]);
    if (!savedUrl) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E1F\u0E25\u0E4C\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 \u0E23\u0E2D\u0E07\u0E23\u0E31\u0E1A PNG, JPG, GIF, WebP \u0E02\u0E19\u0E32\u0E14\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 6 MB" });
      return;
    }
    res.json({
      ok: true,
      url: savedUrl,
      category,
      message: "\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E41\u0E25\u0E30\u0E08\u0E31\u0E14\u0E40\u0E01\u0E47\u0E1A\u0E44\u0E1F\u0E25\u0E4C\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E\u0E25\u0E07\u0E1A\u0E19\u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27"
    });
  });
  router.get("/documents/:key/file", (req, res) => {
    const key = String(req.params.key || "").trim();
    if (!DOCUMENT_KEYS.includes(key)) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E17\u0E35\u0E48\u0E23\u0E49\u0E2D\u0E07\u0E02\u0E2D" });
      return;
    }
    const sessionUser = getSessionFromReq(req, false);
    const doc = appState.documents[key];
    if (doc && doc.visible === false && sessionUser.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E19\u0E35\u0E49\u0E16\u0E39\u0E01\u0E1B\u0E34\u0E14\u0E01\u0E32\u0E23\u0E41\u0E2A\u0E14\u0E07\u0E1C\u0E25\u0E0A\u0E31\u0E48\u0E27\u0E04\u0E23\u0E32\u0E27" });
      return;
    }
    const match = String(doc?.fileUrl || "").trim().match(/^\/uploads\/documents\/([a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp|pdf))$/i);
    if (!doc || !match) {
      res.status(404).json({ ok: false, error: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E01\u0E32\u0E23\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E19\u0E35\u0E49" });
      return;
    }
    const docsDir = import_path.default.resolve(uploadsDir, "documents");
    const resolved = import_path.default.resolve(docsDir, import_path.default.basename(match[1]));
    if (!resolved.startsWith(docsDir + import_path.default.sep) || !import_fs.default.existsSync(resolved)) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E44\u0E1F\u0E25\u0E4C\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E1A\u0E19\u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C" });
      return;
    }
    const ext = match[2].toLowerCase();
    const mimeByExt = {
      pdf: "application/pdf",
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      gif: "image/gif",
      webp: "image/webp"
    };
    const contentType = doc.mimeType || mimeByExt[ext] || "application/octet-stream";
    const isDownload = String(req.query.download || "") === "1";
    const safeDownloadName = sanitizeDownloadFilename(doc.fileName, doc.key, ext);
    const asciiFallback = `document_${doc.key}.${ext}`;
    const dispositionType = isDownload ? "attachment" : "inline";
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", contentType);
    res.setHeader(
      "Content-Disposition",
      `${dispositionType}; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(safeDownloadName)}`
    );
    res.sendFile(resolved);
  });
  router.post("/registrations/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager" && user.role !== "registrar" && user.role !== "school") {
      res.status(403).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19 \u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19 \u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19 \u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E01\u0E48\u0E2D\u0E19\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23" });
      return;
    }
    const editingId = typeof req.body?.id === "string" && req.body.id.trim() ? req.body.id.trim() : null;
    if (user.role === "school" && !appState.registrationOpen && !editingId) {
      res.status(403).json({ ok: false, error: "\u0E02\u0E13\u0E30\u0E19\u0E35\u0E49\u0E23\u0E30\u0E1A\u0E1A\u0E1B\u0E34\u0E14\u0E23\u0E31\u0E1A\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    const schoolId = user.role === "school" ? String(user.schoolId || "") : String(req.body?.schoolId || "").trim();
    const compId = String(req.body?.competitionId || "").trim();
    const comp = APP_COMPETITIONS.find((c) => c.id === compId);
    const level = String(req.body?.level || "").trim();
    if (!comp || !comp.levels.includes(level)) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    if (!appState.schools.some((s) => s.id === schoolId)) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01" });
      return;
    }
    const rawStudents = Array.isArray(req.body?.students) ? req.body.students : [];
    const students = [];
    for (const st of rawStudents) {
      const name = String(st?.name || "").trim();
      if (!name) continue;
      const photoUrl = saveImageToUploadFolder(String(st?.photoUrl || ""), "students", "stu");
      students.push({ name, photoUrl });
    }
    if (students.length === 0 || students.length > comp.teamSize) {
      res.status(400).json({ ok: false, error: `\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E43\u0E2B\u0E49\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 (${comp.type})` });
      return;
    }
    const rawCoaches = Array.isArray(req.body?.coaches) ? req.body.coaches : [];
    const coaches = [];
    for (const c of rawCoaches) {
      const cName = typeof c === "string" ? c.trim() : String(c?.name || "").trim();
      if (!cName) continue;
      const cPhoto = typeof c === "object" && c ? saveImageToUploadFolder(String(c.photoUrl || ""), "coaches", "coach") : "";
      coaches.push({ name: cName, photoUrl: cPhoto });
    }
    if (coaches.length === 0) {
      coaches.push({ name: "\u0E04\u0E23\u0E39\u0E1C\u0E39\u0E49\u0E1D\u0E36\u0E01\u0E2A\u0E2D\u0E19", photoUrl: "" });
    } else if (coaches.length > 3) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E04\u0E23\u0E39\u0E1C\u0E39\u0E49\u0E1D\u0E36\u0E01\u0E2A\u0E2D\u0E19\u0E44\u0E14\u0E49\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14 3 \u0E17\u0E48\u0E32\u0E19" });
      return;
    }
    const qualifyingSong = comp.requiresSongs ? String(req.body?.qualifyingSong || "").trim() : "";
    const finalSong = comp.requiresSongs ? String(req.body?.finalSong || "").trim() : "";
    if (comp.requiresSongs && (!qualifyingSong || !finalSong)) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E15\u0E49\u0E2D\u0E07\u0E23\u0E30\u0E1A\u0E38\u0E40\u0E1E\u0E25\u0E07\u0E23\u0E2D\u0E1A\u0E04\u0E31\u0E14\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E41\u0E25\u0E30\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A\u0E16\u0E49\u0E27\u0E19" });
      return;
    }
    let removedImages = [];
    let msg = "";
    if (editingId) {
      const idx = appState.registrations.findIndex((r) => r.id === editingId);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E41\u0E01\u0E49\u0E44\u0E02" });
        return;
      }
      const existing = appState.registrations[idx];
      if (user.role === "school" && existing.schoolId !== schoolId) {
        res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E41\u0E01\u0E49\u0E44\u0E02\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E02\u0E2D\u0E07\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E2D\u0E37\u0E48\u0E19" });
        return;
      }
      removedImages = collectRegImages(existing);
      appState.registrations[idx] = {
        id: editingId,
        schoolId: user.role === "admin" || user.role === "manager" || user.role === "registrar" ? schoolId : existing.schoolId,
        competitionId: compId,
        level,
        students,
        coaches,
        qualifyingSong,
        finalSong
      };
      msg = "\u0E41\u0E01\u0E49\u0E44\u0E02\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    } else {
      const newReg = {
        id: `reg-${Date.now()}-${import_crypto.default.randomBytes(2).toString("hex")}`,
        schoolId,
        competitionId: compId,
        level,
        students,
        coaches,
        qualifyingSong,
        finalSong
      };
      appState.registrations.push(newReg);
      msg = "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    }
    saveStore(appState);
    removedImages.forEach(deleteUploadIfUnused);
    res.json({ ok: true, message: msg, state: buildClientState(user) });
  });
  router.post("/registrations/delete", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager" && user.role !== "registrar" && user.role !== "school") {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E25\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23" });
      return;
    }
    const id = String(req.body?.id || "").trim();
    const idx = appState.registrations.findIndex((r) => r.id === id);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E25\u0E1A" });
      return;
    }
    const target = appState.registrations[idx];
    if (user.role === "school" && target.schoolId !== user.schoolId) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E25\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E02\u0E2D\u0E07\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E2D\u0E37\u0E48\u0E19\u0E44\u0E14\u0E49" });
      return;
    }
    const removedImages = collectRegImages(target);
    appState.registrations.splice(idx, 1);
    delete appState.absentRegs[id];
    delete appState.recusedJudges[id];
    delete appState.scores[id];
    delete appState.scoreCriteriaDetails[id];
    delete appState.roundScores[id];
    delete appState.roundScoreCriteriaDetails[id];
    delete appState.checkIns[id];
    saveStore(appState);
    removedImages.forEach(deleteUploadIfUnused);
    res.json({ ok: true, message: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/competition/checkin", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager" && user.role !== "registrar") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A \u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19 \u0E2B\u0E23\u0E37\u0E2D\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const status = String(req.body?.status || "").trim();
    if (!["checked_in", "pending", "absent"].includes(status)) {
      res.status(400).json({ ok: false, error: "\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E01\u0E32\u0E23\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const regId = String(req.body?.registrationId || "").trim();
    const rawRegIds = Array.isArray(req.body?.registrationIds) ? req.body.registrationIds.map((id) => String(id || "").trim()).filter(Boolean) : [];
    const batchSchoolId = String(req.body?.schoolId || "").trim();
    const batchCompId = String(req.body?.competitionId || "").trim();
    const batchLevel = String(req.body?.level || "").trim();
    const pendingOnly = Boolean(req.body?.pendingOnly);
    let targetRegs = [];
    if (regId) {
      const found = appState.registrations.find((r) => r.id === regId);
      if (found) targetRegs = [found];
    } else if (rawRegIds.length > 0) {
      const idSet = new Set(rawRegIds);
      targetRegs = appState.registrations.filter((r) => idSet.has(r.id));
    } else if (pendingOnly) {
      targetRegs = appState.registrations.filter((r) => {
        if (batchSchoolId && r.schoolId !== batchSchoolId) return false;
        if (batchCompId && batchCompId !== "all" && r.competitionId !== batchCompId) return false;
        if (batchLevel && batchLevel !== "\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14" && String(r.level || "").trim() !== batchLevel) return false;
        const isCheckedIn = Boolean(appState.checkIns[r.id]?.checkedIn);
        const isAbsent = Boolean(appState.absentRegs[r.id]);
        return !isCheckedIn && !isAbsent;
      });
    } else if (batchSchoolId && batchCompId) {
      targetRegs = appState.registrations.filter(
        (r) => r.schoolId === batchSchoolId && r.competitionId === batchCompId && (!batchLevel || batchLevel === "\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14" || String(r.level || "").trim() === batchLevel)
      );
    }
    if (targetRegs.length === 0) {
      res.status(404).json({ ok: false, error: pendingOnly ? "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E17\u0E35\u0E21\u0E17\u0E35\u0E48\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19\u0E15\u0E31\u0E27" : "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19" });
      return;
    }
    if (status === "absent") {
      const lockedReg = targetRegs.find((reg) => {
        const metaKey = `${reg.competitionId}__${reg.level}`;
        return Boolean(appState.evalMeta[metaKey]?.approved);
      });
      if (lockedReg) {
        res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E1B\u0E23\u0E31\u0E1A\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E44\u0E21\u0E48\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E44\u0E14\u0E49" });
        return;
      }
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    targetRegs.forEach((reg) => {
      if (status === "absent") {
        appState.absentRegs[reg.id] = true;
        delete appState.scores[reg.id];
        delete appState.scoreCriteriaDetails[reg.id];
        delete appState.roundScores[reg.id];
        delete appState.roundScoreCriteriaDetails[reg.id];
        delete appState.checkIns[reg.id];
      } else if (status === "checked_in") {
        delete appState.absentRegs[reg.id];
        appState.checkIns[reg.id] = {
          checkedIn: true,
          checkedInAt: nowIso,
          updatedBy: user.displayName
        };
      } else {
        delete appState.absentRegs[reg.id];
        delete appState.checkIns[reg.id];
      }
    });
    saveStore(appState);
    const isBatch = targetRegs.length > 1 || Boolean(batchSchoolId) || pendingOnly;
    const msg = status === "checked_in" ? isBatch ? `\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19\u0E15\u0E31\u0E27\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E1A\u0E1A\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27 (${targetRegs.length} \u0E17\u0E35\u0E21)` : "\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19\u0E15\u0E31\u0E27\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27" : status === "absent" ? pendingOnly ? `\u0E41\u0E08\u0E49\u0E07\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E44\u0E21\u0E48\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E17\u0E35\u0E21\u0E17\u0E35\u0E48\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27 (${targetRegs.length} \u0E17\u0E35\u0E21)` : isBatch ? `\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E44\u0E21\u0E48\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E17\u0E31\u0E49\u0E07\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27 (${targetRegs.length} \u0E17\u0E35\u0E21)` : "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E44\u0E21\u0E48\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27" : isBatch ? `\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19\u0E15\u0E31\u0E27\u0E17\u0E31\u0E49\u0E07\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27 (${targetRegs.length} \u0E17\u0E35\u0E21)` : "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19\u0E15\u0E31\u0E27\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    res.json({ ok: true, message: msg, state: buildClientState(user) });
  });
  router.post("/schedules/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const key = String(req.body?.key || "").trim();
    if (!key) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E2B\u0E31\u0E2A\u0E15\u0E32\u0E23\u0E32\u0E07\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
      return;
    }
    appState.schedules[key] = {
      venue: String(req.body?.venue || "").trim() || EVENT_VENUE_TH,
      dateLabel: String(req.body?.dateLabel || "").trim() || EVENT_DATE_TH,
      timeRange: String(req.body?.timeRange || "").trim() || "08.30 - 12.00 \u0E19.",
      notes: String(req.body?.notes || "").trim()
    };
    saveStore(appState);
    res.json({ ok: true, message: "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E15\u0E32\u0E23\u0E32\u0E07\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/criteria/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const competitionId = String(req.body?.competitionId || "").trim();
    if (!APP_COMPETITIONS.some((c) => c.id === competitionId)) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
      return;
    }
    const items = Array.isArray(req.body?.criteria) ? req.body.criteria : [];
    const cleaned = [];
    items.forEach((it, idx) => {
      const label = String(it?.label || "").trim();
      const max = Number(it?.max || 0);
      if (!label || !Number.isFinite(max) || max <= 0) return;
      const key = String(it?.key || "").trim() || `crit_${competitionId}_${Date.now()}_${idx + 1}`;
      cleaned.push({ key, label, max, maxLabel: `${max} \u0E04\u0E30\u0E41\u0E19\u0E19` });
    });
    if (cleaned.length === 0) {
      res.status(400).json({ ok: false, error: "\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E40\u0E01\u0E13\u0E11\u0E4C\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 1 \u0E02\u0E49\u0E2D" });
      return;
    }
    appState.customCriteriaByComp[competitionId] = cleaned;
    saveStore(appState);
    res.json({ ok: true, message: "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E40\u0E01\u0E13\u0E11\u0E4C\u0E01\u0E32\u0E23\u0E43\u0E2B\u0E49\u0E04\u0E30\u0E41\u0E19\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/criteria/reset", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const competitionId = String(req.body?.competitionId || "").trim();
    if (!APP_COMPETITIONS.some((c) => c.id === competitionId)) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
      return;
    }
    appState.customCriteriaByComp[competitionId] = getDefaultAppCriteria(competitionId);
    saveStore(appState);
    res.json({ ok: true, message: "\u0E04\u0E37\u0E19\u0E04\u0E48\u0E32\u0E40\u0E01\u0E13\u0E11\u0E4C\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/admin/schools/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = typeof req.body?.id === "string" && req.body.id.trim() ? req.body.id.trim() : null;
    const schoolCode = String(req.body?.schoolCode || "").trim();
    const name = String(req.body?.name || "").trim();
    const director = String(req.body?.director || "").trim() || "-";
    const phone = String(req.body?.phone || "").trim() || "-";
    const password = String(req.body?.password || "").trim();
    if (!schoolCode || !name) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32\u0E41\u0E25\u0E30\u0E0A\u0E37\u0E48\u0E2D\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19" });
      return;
    }
    if (appState.schools.some((s) => s.id !== id && s.schoolCode.trim() === schoolCode)) {
      res.status(409).json({ ok: false, error: "\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32\u0E19\u0E35\u0E49\u0E21\u0E35\u0E43\u0E19\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    let msg = "";
    if (id) {
      const idx = appState.schools.findIndex((s) => s.id === id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19" });
        return;
      }
      appState.schools[idx] = {
        ...appState.schools[idx],
        schoolCode,
        name,
        director,
        phone,
        passwordHash: password ? hashSecret(password) : appState.schools[idx].passwordHash
      };
      msg = "\u0E41\u0E01\u0E49\u0E44\u0E02\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    } else {
      const safeSlug = schoolCode.replace(/[^a-zA-Z0-9_-]/g, "") || import_crypto.default.randomBytes(3).toString("hex");
      appState.schools.push({
        id: `sch-${safeSlug}-${Date.now()}`,
        schoolCode,
        passwordHash: hashSecret(password || "1234"),
        name,
        director,
        phone
      });
      msg = "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    }
    saveStore(appState);
    res.json({ ok: true, message: msg, state: buildClientState(user) });
  });
  router.post("/admin/schools/delete", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = String(req.body?.id || "").trim();
    const before = appState.schools.length;
    appState.schools = appState.schools.filter((s) => s.id !== id);
    if (appState.schools.length === before) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19" });
      return;
    }
    const removedImages = [];
    appState.registrations = appState.registrations.filter((r) => {
      if (r.schoolId === id) {
        removedImages.push(...collectRegImages(r));
        delete appState.scores[r.id];
        delete appState.scoreCriteriaDetails[r.id];
        delete appState.roundScores[r.id];
        delete appState.roundScoreCriteriaDetails[r.id];
        delete appState.checkIns[r.id];
        delete appState.absentRegs[r.id];
        delete appState.recusedJudges[r.id];
        return false;
      }
      return true;
    });
    saveStore(appState);
    removedImages.forEach(deleteUploadIfUnused);
    res.json({ ok: true, message: "\u0E25\u0E1A\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/admin/judges/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = typeof req.body?.id === "string" && req.body.id.trim() ? req.body.id.trim() : null;
    const username = String(req.body?.username || "").trim();
    const password = String(req.body?.password || "").trim();
    const name = String(req.body?.name || "").trim();
    const position = String(req.body?.position || "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19").trim() || "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19";
    const competitionId = String(req.body?.competitionId || "comp-1").trim();
    const level = String(req.body?.level || "").trim();
    const schoolId = String(req.body?.schoolId || "").trim();
    const photoUrl = saveImageToUploadFolder(String(req.body?.photoUrl || ""), "judges", "jdg");
    const comp = APP_COMPETITIONS.find((c) => c.id === competitionId);
    if (!comp || !comp.levels.includes(level)) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    if (schoolId && !appState.schools.some((s) => s.id === schoolId)) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01" });
      return;
    }
    if (!username || !name) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01 Username \u0E41\u0E25\u0E30\u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    if (appState.judges.some((j) => j.id !== id && j.username.trim() === username)) {
      res.status(409).json({ ok: false, error: "Username \u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E19\u0E35\u0E49\u0E21\u0E35\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    let oldPhoto = "";
    let msg = "";
    if (id) {
      const idx = appState.judges.findIndex((j) => j.id === id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
        return;
      }
      oldPhoto = appState.judges[idx].photoUrl || "";
      appState.judges[idx] = {
        ...appState.judges[idx],
        username,
        name,
        position,
        competitionId,
        level,
        schoolId,
        photoUrl,
        passwordHash: password ? hashSecret(password) : appState.judges[idx].passwordHash
      };
      msg = "\u0E41\u0E01\u0E49\u0E44\u0E02\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    } else {
      appState.judges.push({
        id: `jdg-${Date.now()}-${import_crypto.default.randomBytes(2).toString("hex")}`,
        username,
        passwordHash: hashSecret(password || "1234"),
        name,
        position,
        competitionId,
        level,
        schoolId,
        photoUrl
      });
      msg = "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    }
    saveStore(appState);
    if (oldPhoto && oldPhoto !== photoUrl) deleteUploadIfUnused(oldPhoto);
    res.json({ ok: true, message: msg, state: buildClientState(user) });
  });
  router.post("/admin/judges/delete", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = String(req.body?.id || "").trim();
    const target = appState.judges.find((j) => j.id === id);
    if (!target) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    appState.judges = appState.judges.filter((j) => j.id !== id);
    Object.keys(appState.recusedJudges).forEach((regId) => {
      if (appState.recusedJudges[regId]?.[id]) {
        delete appState.recusedJudges[regId][id];
        if (Object.keys(appState.recusedJudges[regId]).length === 0) {
          delete appState.recusedJudges[regId];
        }
      }
    });
    saveStore(appState);
    if (target.photoUrl) deleteUploadIfUnused(target.photoUrl);
    res.json({ ok: true, message: "\u0E25\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/admin/managers/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = typeof req.body?.id === "string" && req.body.id.trim() ? req.body.id.trim() : null;
    const username = String(req.body?.username || "").trim();
    const password = String(req.body?.password || "").trim();
    const name = String(req.body?.name || "").trim();
    const phone = String(req.body?.phone || "").trim() || "-";
    if (!username || !name) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01 Username \u0E41\u0E25\u0E30\u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
      return;
    }
    if (!id && password.length < 4) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
      return;
    }
    if (id && password && password.length < 4) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E43\u0E2B\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
      return;
    }
    if (appState.managers.some((m) => m.id !== id && m.username.trim() === username)) {
      res.status(409).json({ ok: false, error: "Username \u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E19\u0E35\u0E49\u0E21\u0E35\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    let msg = "";
    if (id) {
      const idx = appState.managers.findIndex((m) => m.id === id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
        return;
      }
      appState.managers[idx] = {
        ...appState.managers[idx],
        username,
        name,
        phone,
        passwordHash: password ? hashSecret(password) : appState.managers[idx].passwordHash
      };
      msg = "\u0E41\u0E01\u0E49\u0E44\u0E02\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    } else {
      appState.managers.push({
        id: `mgr-${Date.now()}-${import_crypto.default.randomBytes(2).toString("hex")}`,
        username,
        passwordHash: hashSecret(password),
        name,
        phone
      });
      msg = "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    }
    saveStore(appState);
    res.json({ ok: true, message: msg, state: buildClientState(user) });
  });
  router.post("/admin/managers/delete", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = String(req.body?.id || "").trim();
    const before = appState.managers.length;
    appState.managers = appState.managers.filter((m) => m.id !== id);
    if (appState.managers.length === before) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
      return;
    }
    saveStore(appState);
    res.json({ ok: true, message: "\u0E25\u0E1A\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/admin/registrars/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = typeof req.body?.id === "string" && req.body.id.trim() ? req.body.id.trim() : null;
    const username = String(req.body?.username || "").trim();
    const password = String(req.body?.password || "").trim();
    const name = String(req.body?.name || "").trim();
    const phone = String(req.body?.phone || "").trim() || "-";
    if (!username || !name) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01 Username \u0E41\u0E25\u0E30\u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19" });
      return;
    }
    if (!id && password.length < 4) {
      res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
      return;
    }
    if (id && password && password.length < 4) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E43\u0E2B\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
      return;
    }
    if (appState.registrars.some((r) => r.id !== id && r.username.trim() === username)) {
      res.status(409).json({ ok: false, error: "Username \u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E19\u0E35\u0E49\u0E21\u0E35\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    let msg = "";
    if (id) {
      const idx = appState.registrars.findIndex((r) => r.id === id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19" });
        return;
      }
      appState.registrars[idx] = {
        ...appState.registrars[idx],
        username,
        name,
        phone,
        passwordHash: password ? hashSecret(password) : appState.registrars[idx].passwordHash
      };
      msg = "\u0E41\u0E01\u0E49\u0E44\u0E02\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    } else {
      appState.registrars.push({
        id: `regis-${Date.now()}-${import_crypto.default.randomBytes(2).toString("hex")}`,
        username,
        passwordHash: hashSecret(password),
        name,
        phone
      });
      msg = "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27";
    }
    saveStore(appState);
    res.json({ ok: true, message: msg, state: buildClientState(user) });
  });
  router.post("/admin/registrars/delete", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const id = String(req.body?.id || "").trim();
    const before = appState.registrars.length;
    appState.registrars = appState.registrars.filter((r) => r.id !== id);
    if (appState.registrars.length === before) {
      res.status(404).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19" });
      return;
    }
    saveStore(appState);
    res.json({ ok: true, message: "\u0E25\u0E1A\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/admin/settings", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    if (typeof req.body?.registrationOpen === "boolean") {
      appState.registrationOpen = req.body.registrationOpen;
    }
    if (req.body?.newsTicker && typeof req.body.newsTicker === "object") {
      const nt = req.body.newsTicker;
      appState.newsTicker = {
        enabled: typeof nt.enabled === "boolean" ? nt.enabled : appState.newsTicker.enabled,
        text: typeof nt.text === "string" ? nt.text.replace(/\s+/g, " ").trim().slice(0, 800) : appState.newsTicker.text
      };
    }
    if (req.body?.menuPermissions && typeof req.body.menuPermissions === "object") {
      for (const [k, v] of Object.entries(req.body.menuPermissions)) {
        if (Object.prototype.hasOwnProperty.call(appState.menuPermissions, k)) {
          appState.menuPermissions[k] = Boolean(v);
        }
      }
    }
    let refreshedToken;
    if (req.body?.adminCredentials && typeof req.body.adminCredentials === "object") {
      const c = req.body.adminCredentials;
      const curPass = String(c.currentPass || "").trim();
      const newUser = String(c.newUsername || "").trim();
      const newDisplay = String(c.newDisplayName || "").trim();
      const newPass = String(c.newPass || "").trim();
      if (!verifySecret(curPass, appState.adminCredentials.passwordHash)) {
        res.status(400).json({ ok: false, error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E1B\u0E31\u0E08\u0E08\u0E38\u0E1A\u0E31\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
        return;
      }
      if (!newUser) {
        res.status(400).json({ ok: false, error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49 Admin" });
        return;
      }
      if (newPass && newPass.length < 4) {
        res.status(400).json({ ok: false, error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E43\u0E2B\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
        return;
      }
      appState.adminCredentials.username = newUser;
      if (newDisplay) {
        appState.adminCredentials.displayName = newDisplay;
        user.displayName = newDisplay;
      }
      if (newPass) {
        appState.adminCredentials.passwordHash = hashSecret(newPass);
      }
      refreshedToken = signAppToken(user);
      setSessionCookie(req, res, refreshedToken);
    }
    saveStore(appState);
    res.json({
      ok: true,
      ...refreshedToken ? { token: refreshedToken } : {},
      message: "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E01\u0E32\u0E23\u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/admin/backgrounds", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const key = String(req.body?.key || "").trim();
    const allowed = [
      "bannerBgUrl",
      "cardLogoUrl",
      "studentCardBgUrl",
      "coachCardBgUrl",
      "judgeCardBgUrl",
      "certBgUrl"
    ];
    if (!allowed.includes(key)) {
      res.status(400).json({ ok: false, error: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E20\u0E32\u0E1E\u0E1E\u0E37\u0E49\u0E19\u0E2B\u0E25\u0E31\u0E07\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const rawVal = String(req.body?.dataUrl || "").trim();
    const oldVal = appState.backgrounds[key] || "";
    if (!rawVal) {
      appState.backgrounds[key] = "";
      saveStore(appState);
      if (oldVal) deleteUploadIfUnused(oldVal);
      res.json({ ok: true, message: "\u0E25\u0E1A\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E\u0E1E\u0E37\u0E49\u0E19\u0E2B\u0E25\u0E31\u0E07\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
      return;
    }
    const savedUrl = saveImageToUploadFolder(rawVal, "backgrounds", `bg_${key}`);
    if (!savedUrl) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E44\u0E1F\u0E25\u0E4C\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E\u0E1E\u0E37\u0E49\u0E19\u0E2B\u0E25\u0E31\u0E07\u0E44\u0E14\u0E49 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E43\u0E0A\u0E49\u0E44\u0E1F\u0E25\u0E4C PNG, JPG, GIF \u0E2B\u0E23\u0E37\u0E2D WebP" });
      return;
    }
    appState.backgrounds[key] = savedUrl;
    saveStore(appState);
    if (oldVal && oldVal !== savedUrl) deleteUploadIfUnused(oldVal);
    res.json({ ok: true, url: savedUrl, message: "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E20\u0E32\u0E1E\u0E1E\u0E37\u0E49\u0E19\u0E2B\u0E25\u0E31\u0E07\u0E25\u0E07\u0E1A\u0E19\u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27", state: buildClientState(user) });
  });
  router.post("/admin/documents", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E2B\u0E23\u0E37\u0E2D\u0E25\u0E1A\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E44\u0E14\u0E49" });
      return;
    }
    const key = String(req.body?.key || "").trim();
    if (!DOCUMENT_KEYS.includes(key)) {
      res.status(400).json({ ok: false, error: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const defaults = getDefaultDocuments();
    const oldUrl = appState.documents[key]?.fileUrl || "";
    const currentVisible = appState.documents[key]?.visible !== false;
    const rawDataUrl = String(req.body?.dataUrl || "").trim();
    if (!rawDataUrl) {
      appState.documents[key] = { ...defaults[key], visible: currentVisible };
      saveStore(appState);
      if (oldUrl) deleteUploadIfUnused(oldUrl);
      res.json({
        ok: true,
        message: `\u0E25\u0E1A\u0E44\u0E1F\u0E25\u0E4C\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23 "${defaults[key].title}" \u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27`,
        state: buildClientState(user)
      });
      return;
    }
    const saved = saveDocumentToUploadFolder(rawDataUrl, key);
    if (!saved) {
      res.status(400).json({
        ok: false,
        error: "\u0E23\u0E39\u0E1B\u0E41\u0E1A\u0E1A\u0E44\u0E1F\u0E25\u0E4C\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 \u0E23\u0E2D\u0E07\u0E23\u0E31\u0E1A\u0E40\u0E09\u0E1E\u0E32\u0E30 PDF, PNG, JPG, GIF \u0E2B\u0E23\u0E37\u0E2D WebP (\u0E02\u0E19\u0E32\u0E14\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 15 MB)"
      });
      return;
    }
    const requestedName = String(req.body?.fileName || "").trim();
    const cleanFileName = sanitizeDownloadFilename(requestedName, defaults[key].title, saved.ext);
    appState.documents[key] = {
      key,
      title: defaults[key].title,
      fileUrl: saved.fileUrl,
      fileName: cleanFileName,
      mimeType: saved.mimeType,
      fileSize: saved.fileSize,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      visible: currentVisible
    };
    saveStore(appState);
    if (oldUrl && oldUrl !== saved.fileUrl) deleteUploadIfUnused(oldUrl);
    res.json({
      ok: true,
      message: `\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23 "${defaults[key].title}" \u0E25\u0E07\u0E1A\u0E19\u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27`,
      state: buildClientState(user)
    });
  });
  router.post("/admin/documents/visibility", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E01\u0E32\u0E23\u0E21\u0E2D\u0E07\u0E40\u0E2B\u0E47\u0E19\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E44\u0E14\u0E49" });
      return;
    }
    const key = String(req.body?.key || "").trim();
    if (!DOCUMENT_KEYS.includes(key)) {
      res.status(400).json({ ok: false, error: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    if (typeof req.body?.visible !== "boolean") {
      res.status(400).json({ ok: false, error: "\u0E04\u0E48\u0E32\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E01\u0E32\u0E23\u0E41\u0E2A\u0E14\u0E07\u0E1C\u0E25\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const defaults = getDefaultDocuments();
    const existing = appState.documents[key] || defaults[key];
    appState.documents[key] = {
      ...defaults[key],
      ...existing,
      key,
      title: defaults[key].title,
      visible: req.body.visible
    };
    saveStore(appState);
    res.json({
      ok: true,
      message: `${req.body.visible ? "\u0E40\u0E1B\u0E34\u0E14\u0E41\u0E2A\u0E14\u0E07\u0E1C\u0E25" : "\u0E0B\u0E48\u0E2D\u0E19"}\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23 "${defaults[key].title}" \u0E43\u0E19\u0E40\u0E21\u0E19\u0E39\u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27`,
      state: buildClientState(user)
    });
  });
  router.post("/admin/approval", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const metaKey = String(req.body?.metaKey || "").trim();
    const approved = Boolean(req.body?.approved);
    if (!metaKey || !metaKey.includes("__")) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34" });
      return;
    }
    const prevMeta = appState.evalMeta[metaKey];
    appState.evalMeta[metaKey] = {
      ...prevMeta || {},
      status: approved ? "completed" : "judging",
      approved
    };
    saveStore(appState);
    res.json({
      ok: true,
      message: approved ? "\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27" : "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/admin/scores/save", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin" && user.role !== "manager") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const competitionId = String(req.body?.competitionId || "").trim();
    const level = String(req.body?.level || "").trim();
    const comp = APP_COMPETITIONS.find((c) => c.id === competitionId);
    if (!comp || !comp.levels.includes(level)) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const metaKey = `${competitionId}__${level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E2B\u0E23\u0E37\u0E2D\u0E41\u0E01\u0E49\u0E44\u0E02\u0E04\u0E30\u0E41\u0E19\u0E19\u0E44\u0E14\u0E49" });
      return;
    }
    const isTwoRound = isTwoRoundCompetition(competitionId);
    const reqRound = req.body?.round === "final" ? "final" : "qualifying";
    const assignedJudgeIds = new Set(
      appState.judges.filter((j) => j.competitionId === competitionId && j.level === level).map((j) => j.id)
    );
    const entries = Array.isArray(req.body?.entries) ? req.body.entries : [];
    for (const entry of entries) {
      const regId = String(entry?.registrationId || "").trim();
      const reg = appState.registrations.find((r) => r.id === regId);
      if (!reg || reg.competitionId !== competitionId || reg.level !== level) continue;
      if (appState.absentRegs[regId]) continue;
      const judgeScoresInput = entry?.judgeScores && typeof entry.judgeScores === "object" ? entry.judgeScores : {};
      for (const [judgeId, rawVal] of Object.entries(judgeScoresInput)) {
        if (!assignedJudgeIds.has(judgeId)) continue;
        if (appState.recusedJudges[regId]?.[judgeId]) continue;
        const isBlank = rawVal === "" || rawVal === null || rawVal === void 0;
        if (isBlank) {
          if (isTwoRound) {
            const prevRounds = appState.roundScores[regId] || {};
            if (prevRounds[reqRound]) {
              delete prevRounds[reqRound][judgeId];
            }
            const hasFinal = Object.keys(prevRounds.final || {}).length > 0;
            const activeRound = hasFinal ? "final" : "qualifying";
            appState.scores[regId] = { ...prevRounds[activeRound] || {} };
          } else {
            if (appState.scores[regId]) {
              delete appState.scores[regId][judgeId];
            }
          }
          continue;
        }
        const num = Number(rawVal);
        if (!Number.isFinite(num) || num < 0 || num > 100) {
          res.status(400).json({ ok: false, error: "\u0E04\u0E30\u0E41\u0E19\u0E19\u0E15\u0E49\u0E2D\u0E07\u0E2D\u0E22\u0E39\u0E48\u0E23\u0E30\u0E2B\u0E27\u0E48\u0E32\u0E07 0 \u0E16\u0E36\u0E07 100 \u0E04\u0E30\u0E41\u0E19\u0E19" });
          return;
        }
        const rounded = Number(num.toFixed(2));
        if (isTwoRound) {
          const prevRounds = appState.roundScores[regId] || {};
          if (!prevRounds.qualifying && reqRound === "final" && appState.scores[regId] && Object.keys(appState.scores[regId]).length > 0) {
            prevRounds.qualifying = { ...appState.scores[regId] };
          }
          const nextRoundScores = {
            ...prevRounds,
            [reqRound]: { ...prevRounds[reqRound] || {}, [judgeId]: rounded }
          };
          appState.roundScores[regId] = nextRoundScores;
          const hasFinal = Object.keys(nextRoundScores.final || {}).length > 0;
          const activeRound = hasFinal ? "final" : "qualifying";
          appState.scores[regId] = { ...nextRoundScores[activeRound] || {} };
        } else {
          appState.scores[regId] = { ...appState.scores[regId] || {}, [judgeId]: rounded };
        }
      }
    }
    const prevMeta = appState.evalMeta[metaKey];
    appState.evalMeta[metaKey] = {
      ...prevMeta || {},
      status: prevMeta?.approved ? "completed" : "judging",
      approved: Boolean(prevMeta?.approved)
    };
    saveStore(appState);
    res.json({
      ok: true,
      message: isTwoRound ? `\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E1C\u0E25\u0E04\u0E30\u0E41\u0E19\u0E19\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19${reqRound === "final" ? "\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19" : "\u0E23\u0E2D\u0E1A\u0E04\u0E31\u0E14\u0E40\u0E25\u0E37\u0E2D\u0E01"}\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27` : "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E1C\u0E25\u0E04\u0E30\u0E41\u0E19\u0E19\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/judge/scores", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "judge" || !user.judgeId) {
      res.status(403).json({ ok: false, error: "\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E17\u0E35\u0E48\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const judge = appState.judges.find((j) => j.id === user.judgeId);
    if (!judge) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    const metaKey = `${judge.competitionId}__${judge.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E41\u0E01\u0E49\u0E44\u0E02\u0E04\u0E30\u0E41\u0E19\u0E19\u0E44\u0E14\u0E49" });
      return;
    }
    const isTwoRound = isTwoRoundCompetition(judge.competitionId);
    const reqRound = req.body?.round === "final" ? "final" : "qualifying";
    const entries = Array.isArray(req.body?.entries) ? req.body.entries : [];
    const criteriaList = judge.competitionId === "comp-7" ? [{ key: "correctAnswers", label: "\u0E08\u0E33\u0E19\u0E27\u0E19\u0E02\u0E49\u0E2D\u0E2A\u0E2D\u0E1A\u0E17\u0E35\u0E48\u0E15\u0E2D\u0E1A\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07", max: 100 }] : appState.customCriteriaByComp[judge.competitionId] || getDefaultAppCriteria(judge.competitionId);
    for (const entry of entries) {
      const regId = String(entry?.registrationId || "").trim();
      const reg = appState.registrations.find((r) => r.id === regId);
      if (!reg || reg.competitionId !== judge.competitionId || reg.level !== judge.level) continue;
      if (appState.absentRegs[regId]) continue;
      if (appState.recusedJudges[regId]?.[judge.id]) continue;
      if (!appState.checkIns[regId]?.checkedIn) {
        res.status(400).json({
          ok: false,
          error: "\u0E19\u0E31\u0E01\u0E40\u0E23\u0E35\u0E22\u0E19 / \u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19 \u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E01\u0E31\u0E1A\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48"
        });
        return;
      }
      const rawCriteria = entry?.criteria && typeof entry.criteria === "object" ? entry.criteria : {};
      const detailOut = {};
      let total = 0;
      let hasAny = false;
      for (const crit of criteriaList) {
        const rawVal = rawCriteria[crit.key];
        if (rawVal !== "" && rawVal !== void 0 && rawVal !== null && !Number.isNaN(Number(rawVal))) {
          const clamped = Math.max(0, Math.min(Number(crit.max || 100), Number(rawVal)));
          const rounded = Number(clamped.toFixed(2));
          detailOut[crit.key] = rounded;
          total += rounded;
          hasAny = true;
        }
      }
      if (hasAny) {
        if (total > 100) {
          res.status(400).json({ ok: false, error: "\u0E04\u0E30\u0E41\u0E19\u0E19\u0E23\u0E27\u0E21\u0E15\u0E49\u0E2D\u0E07\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 100 \u0E04\u0E30\u0E41\u0E19\u0E19" });
          return;
        }
        const totalRounded = Number(total.toFixed(2));
        if (isTwoRound) {
          const prevRounds = appState.roundScores[regId] || {};
          const prevRoundDetails = appState.roundScoreCriteriaDetails[regId] || {};
          if (!prevRounds.qualifying && reqRound === "final" && appState.scores[regId] && Object.keys(appState.scores[regId]).length > 0) {
            prevRounds.qualifying = { ...appState.scores[regId] };
            if (appState.scoreCriteriaDetails[regId]) {
              prevRoundDetails.qualifying = { ...appState.scoreCriteriaDetails[regId] };
            }
          }
          const nextRoundScores = {
            ...prevRounds,
            [reqRound]: { ...prevRounds[reqRound] || {}, [judge.id]: totalRounded }
          };
          const nextRoundDetails = {
            ...prevRoundDetails,
            [reqRound]: { ...prevRoundDetails[reqRound] || {}, [judge.id]: detailOut }
          };
          appState.roundScores[regId] = nextRoundScores;
          appState.roundScoreCriteriaDetails[regId] = nextRoundDetails;
          const hasFinal = Object.keys(nextRoundScores.final || {}).length > 0;
          const activeLatestRound = hasFinal ? "final" : "qualifying";
          appState.scores[regId] = { ...nextRoundScores[activeLatestRound] || {} };
          appState.scoreCriteriaDetails[regId] = { ...nextRoundDetails[activeLatestRound] || {} };
        } else {
          appState.scores[regId] = { ...appState.scores[regId] || {}, [judge.id]: totalRounded };
          appState.scoreCriteriaDetails[regId] = {
            ...appState.scoreCriteriaDetails[regId] || {},
            [judge.id]: detailOut
          };
        }
      }
    }
    const prevMeta = appState.evalMeta[metaKey];
    appState.evalMeta[metaKey] = {
      ...prevMeta || {},
      status: prevMeta?.approved ? "completed" : "judging",
      approved: Boolean(prevMeta?.approved)
    };
    saveStore(appState);
    res.json({
      ok: true,
      message: isTwoRound ? `\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E04\u0E30\u0E41\u0E19\u0E19${reqRound === "final" ? "\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19" : "\u0E23\u0E2D\u0E1A\u0E04\u0E31\u0E14\u0E40\u0E25\u0E37\u0E2D\u0E01"}\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27 (\u0E2D\u0E31\u0E1B\u0E40\u0E14\u0E15\u0E1C\u0E25\u0E04\u0E30\u0E41\u0E19\u0E19\u0E25\u0E48\u0E32\u0E2A\u0E38\u0E14\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E1C\u0E25\u0E41\u0E25\u0E49\u0E27)` : "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E04\u0E30\u0E41\u0E19\u0E19\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/judge/recuse", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "judge" || !user.judgeId) {
      res.status(403).json({ ok: false, error: "\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E17\u0E35\u0E48\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const judge = appState.judges.find((j) => j.id === user.judgeId);
    if (!judge) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    const metaKey = `${judge.competitionId}__${judge.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07\u0E44\u0E14\u0E49" });
      return;
    }
    const regId = String(req.body?.registrationId || "").trim();
    const reg = appState.registrations.find((r) => r.id === regId);
    if (!reg || reg.competitionId !== judge.competitionId || reg.level !== judge.level) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E19\u0E35\u0E49" });
      return;
    }
    const recused = Boolean(req.body?.recused);
    if (recused) {
      appState.recusedJudges[regId] = { ...appState.recusedJudges[regId] || {}, [judge.id]: true };
      if (appState.scores[regId]) delete appState.scores[regId][judge.id];
      if (appState.scoreCriteriaDetails[regId]) delete appState.scoreCriteriaDetails[regId][judge.id];
      if (appState.roundScores[regId]?.qualifying) delete appState.roundScores[regId].qualifying[judge.id];
      if (appState.roundScores[regId]?.final) delete appState.roundScores[regId].final[judge.id];
      if (appState.roundScoreCriteriaDetails[regId]?.qualifying) delete appState.roundScoreCriteriaDetails[regId].qualifying[judge.id];
      if (appState.roundScoreCriteriaDetails[regId]?.final) delete appState.roundScoreCriteriaDetails[regId].final[judge.id];
    } else {
      if (appState.recusedJudges[regId]) {
        delete appState.recusedJudges[regId][judge.id];
        if (Object.keys(appState.recusedJudges[regId]).length === 0) {
          delete appState.recusedJudges[regId];
        }
      }
    }
    saveStore(appState);
    res.json({
      ok: true,
      message: recused ? "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E44\u0E21\u0E48\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E25\u0E07\u0E04\u0E30\u0E41\u0E19\u0E19 (\u0E17\u0E35\u0E21\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E02\u0E2D\u0E07\u0E15\u0E19) \u0E41\u0E25\u0E49\u0E27 \u0E23\u0E30\u0E1A\u0E1A\u0E08\u0E30\u0E44\u0E21\u0E48\u0E19\u0E33\u0E04\u0E30\u0E41\u0E19\u0E19\u0E02\u0E2D\u0E07\u0E17\u0E48\u0E32\u0E19\u0E21\u0E32\u0E04\u0E33\u0E19\u0E27\u0E13" : "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E44\u0E21\u0E48\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E25\u0E07\u0E04\u0E30\u0E41\u0E19\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/judge/complete", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "judge" || !user.judgeId) {
      res.status(403).json({ ok: false, error: "\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E17\u0E35\u0E48\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const judge = appState.judges.find((j) => j.id === user.judgeId);
    if (!judge) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    const isChairman = judge.position.includes("\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19") && !judge.position.includes("\u0E23\u0E2D\u0E07\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19");
    if (!isChairman) {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1B\u0E23\u0E30\u0E18\u0E32\u0E19\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48\u0E41\u0E08\u0E49\u0E07\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E2A\u0E21\u0E1A\u0E39\u0E23\u0E13\u0E4C\u0E44\u0E14\u0E49" });
      return;
    }
    const metaKey = `${judge.competitionId}__${judge.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    const completed = Boolean(req.body?.completed);
    const prevMeta = appState.evalMeta[metaKey];
    appState.evalMeta[metaKey] = {
      status: prevMeta?.status || "judging",
      approved: Boolean(prevMeta?.approved),
      judgeCompleted: completed,
      judgeCompletedAt: completed ? (/* @__PURE__ */ new Date()).toISOString() : void 0,
      judgeCompletedBy: completed ? judge.name : void 0
    };
    saveStore(appState);
    res.json({
      ok: true,
      message: completed ? "\u0E41\u0E08\u0E49\u0E07\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E2A\u0E21\u0E1A\u0E39\u0E23\u0E13\u0E4C\u0E17\u0E38\u0E01\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E44\u0E1B\u0E22\u0E31\u0E07\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27" : "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E41\u0E08\u0E49\u0E07\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E2A\u0E21\u0E1A\u0E39\u0E23\u0E13\u0E4C\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  router.post("/judge/absent", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "judge" || !user.judgeId) {
      res.status(403).json({ ok: false, error: "\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E17\u0E35\u0E48\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const judge = appState.judges.find((j) => j.id === user.judgeId);
    if (!judge) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    const metaKey = `${judge.competitionId}__${judge.level}`;
    if (appState.evalMeta[metaKey]?.approved) {
      res.status(403).json({ ok: false, error: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E44\u0E14\u0E49" });
      return;
    }
    const regId = String(req.body?.registrationId || "").trim();
    const reg = appState.registrations.find((r) => r.id === regId);
    if (!reg || reg.competitionId !== judge.competitionId || reg.level !== judge.level) {
      res.status(403).json({ ok: false, error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E19\u0E35\u0E49" });
      return;
    }
    const absent = Boolean(req.body?.absent);
    if (absent) {
      appState.absentRegs[regId] = true;
      delete appState.scores[regId];
      delete appState.scoreCriteriaDetails[regId];
      delete appState.roundScores[regId];
      delete appState.roundScoreCriteriaDetails[regId];
      delete appState.checkIns[regId];
      delete appState.recusedJudges[regId];
    } else {
      delete appState.absentRegs[regId];
    }
    saveStore(appState);
    res.json({
      ok: true,
      message: absent ? "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E44\u0E21\u0E48\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27" : "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E44\u0E21\u0E48\u0E40\u0E02\u0E49\u0E32\u0E23\u0E48\u0E27\u0E21\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22\u0E41\u0E25\u0E49\u0E27",
      state: buildClientState(user)
    });
  });
  function collectEmbeddedUploadsForBackup() {
    const out = {};
    const urls = /* @__PURE__ */ new Set();
    Object.values(appState.backgrounds || {}).forEach((u) => {
      if (typeof u === "string" && u.trim()) urls.add(u.trim());
    });
    Object.values(appState.documents || {}).forEach((doc) => {
      if (doc && typeof doc.fileUrl === "string" && doc.fileUrl.trim()) urls.add(doc.fileUrl.trim());
    });
    appState.judges.forEach((j) => {
      if (typeof j.photoUrl === "string" && j.photoUrl.trim()) urls.add(j.photoUrl.trim());
    });
    appState.registrations.forEach((r) => {
      r.students.forEach((st) => {
        if (typeof st.photoUrl === "string" && st.photoUrl.trim()) urls.add(st.photoUrl.trim());
      });
      r.coaches.forEach((co) => {
        if (typeof co.photoUrl === "string" && co.photoUrl.trim()) urls.add(co.photoUrl.trim());
      });
    });
    const mimeByExt = {
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      gif: "image/gif",
      webp: "image/webp",
      pdf: "application/pdf"
    };
    let totalBytes = 0;
    const MAX_EMBED_BYTES = 18 * 1024 * 1024;
    for (const rawUrl of urls) {
      const m = rawUrl.match(/^\/?uploads\/(?:(students|coaches|judges|backgrounds|documents)\/)?([a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp|pdf))$/i);
      if (!m) continue;
      const sub = m[1] ? m[1].toLowerCase() : "";
      const safeFile = import_path.default.basename(m[2]);
      const target = sub ? import_path.default.resolve(uploadsDir, sub, safeFile) : import_path.default.resolve(uploadsDir, safeFile);
      if (!target.startsWith(uploadsDir + import_path.default.sep) || !import_fs.default.existsSync(target)) continue;
      try {
        const stat = import_fs.default.statSync(target);
        if (!stat.isFile() || stat.size > 15 * 1024 * 1024 || totalBytes + stat.size > MAX_EMBED_BYTES) {
          continue;
        }
        const buf = import_fs.default.readFileSync(target);
        const ext = m[3].toLowerCase();
        const mime = mimeByExt[ext] || "application/octet-stream";
        const normKey = sub ? `/uploads/${sub}/${safeFile}` : `/uploads/${safeFile}`;
        out[normKey] = `data:${mime};base64,${buf.toString("base64")}`;
        totalBytes += stat.size;
      } catch {
      }
    }
    return out;
  }
  function restoreEmbeddedUploadEntry(rawKey, dataUrl) {
    const m = String(rawKey || "").trim().match(/^\/?uploads\/(?:(students|coaches|judges|backgrounds|documents)\/)?([a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp|pdf))$/i);
    if (!m) return;
    const matchData = String(dataUrl || "").trim().match(/^data:(application\/pdf|image\/(?:png|jpeg|jpg|gif|webp));base64,([A-Za-z0-9+/=]+)$/i);
    if (!matchData) return;
    const buf = Buffer.from(matchData[2], "base64");
    if (!buf.length || buf.length > 15 * 1024 * 1024) return;
    const sub = m[1] ? m[1].toLowerCase() : "";
    if (sub === "documents") {
      if (!detectDocumentFileType(buf)) return;
    } else {
      if (!detectImageExtension(buf)) return;
    }
    const safeFile = import_path.default.basename(m[2]);
    const targetDir = sub ? import_path.default.resolve(uploadsDir, sub) : import_path.default.resolve(uploadsDir);
    import_fs.default.mkdirSync(targetDir, { recursive: true });
    const targetPath = import_path.default.resolve(targetDir, safeFile);
    if (!targetPath.startsWith(uploadsDir + import_path.default.sep)) return;
    import_fs.default.writeFileSync(targetPath, buf);
  }
  function normalizeRestoredImageUrl(raw, category, prefix) {
    const val = String(raw || "").trim();
    if (!val) return "";
    const uploadMatch = val.match(/^\/?(uploads\/(?:(?:students|coaches|judges|backgrounds)\/)?[a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp))$/i);
    if (uploadMatch) {
      return `/${uploadMatch[1]}`;
    }
    if (/^https?:\/\//i.test(val)) {
      return val;
    }
    if (/^data:image\/(png|jpeg|jpg|gif|webp);base64,/i.test(val)) {
      return saveImageToUploadFolder(val, category, prefix);
    }
    return "";
  }
  router.get("/admin/backup", (req, res) => {
    const user = getSessionFromReq(req, false);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
      return;
    }
    const accountHashes = {
      schools: Object.fromEntries(appState.schools.map((s) => [s.id, s.passwordHash])),
      judges: Object.fromEntries(appState.judges.map((j) => [j.id, j.passwordHash])),
      managers: Object.fromEntries(appState.managers.map((m) => [m.id, m.passwordHash])),
      registrars: Object.fromEntries(appState.registrars.map((r) => [r.id, r.passwordHash]))
    };
    const payload = {
      ...buildClientState(user),
      backupVersion: 2,
      accountHashes,
      embeddedUploads: collectEmbeddedUploadsForBackup(),
      exportedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    res.setHeader("Content-Disposition", `attachment; filename="makhapuja_backup_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json"`);
    res.json(payload);
  });
  router.post("/admin/restore", (req, res) => {
    const user = getSessionFromReq(req, true);
    if (user.role !== "admin") {
      res.status(403).json({ ok: false, error: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48\u0E19\u0E33\u0E40\u0E02\u0E49\u0E32\u0E44\u0E1F\u0E25\u0E4C\u0E2A\u0E33\u0E23\u0E2D\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E14\u0E49" });
      return;
    }
    const rawBody = req.body;
    const rawBackup = rawBody && typeof rawBody === "object" && !Array.isArray(rawBody) && rawBody.backup && typeof rawBody.backup === "object" ? rawBody.backup : rawBody;
    if (!rawBackup || typeof rawBackup !== "object" || Array.isArray(rawBackup)) {
      res.status(400).json({ ok: false, error: "\u0E23\u0E39\u0E1B\u0E41\u0E1A\u0E1A\u0E44\u0E1F\u0E25\u0E4C\u0E2A\u0E33\u0E23\u0E2D\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25 JSON \u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const hasCoreCollections = Array.isArray(rawBackup.schools) || Array.isArray(rawBackup.registrations) || rawBackup.schedules && typeof rawBackup.schedules === "object";
    if (!hasCoreCollections) {
      res.status(400).json({ ok: false, error: "\u0E44\u0E1F\u0E25\u0E4C JSON \u0E19\u0E35\u0E49\u0E44\u0E21\u0E48\u0E43\u0E0A\u0E48\u0E44\u0E1F\u0E25\u0E4C\u0E2A\u0E33\u0E23\u0E2D\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E02\u0E2D\u0E07\u0E23\u0E30\u0E1A\u0E1A\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
      return;
    }
    if (rawBackup.embeddedUploads && typeof rawBackup.embeddedUploads === "object" && !Array.isArray(rawBackup.embeddedUploads)) {
      for (const [k, v] of Object.entries(rawBackup.embeddedUploads)) {
        if (typeof v === "string") {
          restoreEmbeddedUploadEntry(k, v);
        }
      }
    }
    const defaults = createInitialAppStore();
    const fallbackHash = hashSecret("1234");
    const isScryptHash = (h) => typeof h === "string" && /^[0-9a-f]{32}:[0-9a-f]{128}$/i.test(h.trim());
    const prevSchoolHashById = new Map(appState.schools.map((s) => [s.id, s.passwordHash]));
    const prevJudgeHashById = new Map(appState.judges.map((j) => [j.id, j.passwordHash]));
    const prevManagerHashById = new Map(appState.managers.map((m) => [m.id, m.passwordHash]));
    const prevRegistrarHashById = new Map(appState.registrars.map((r) => [r.id, r.passwordHash]));
    const hashesObj = rawBackup.accountHashes && typeof rawBackup.accountHashes === "object" ? rawBackup.accountHashes : {};
    const schoolHashMap = hashesObj.schools && typeof hashesObj.schools === "object" ? hashesObj.schools : {};
    const judgeHashMap = hashesObj.judges && typeof hashesObj.judges === "object" ? hashesObj.judges : {};
    const managerHashMap = hashesObj.managers && typeof hashesObj.managers === "object" ? hashesObj.managers : {};
    const registrarHashMap = hashesObj.registrars && typeof hashesObj.registrars === "object" ? hashesObj.registrars : {};
    const nextSchools = Array.isArray(rawBackup.schools) ? rawBackup.schools.filter((s) => s && typeof s === "object" && String(s.id || "").trim() && String(s.schoolCode || "").trim()).map((s) => {
      const id = String(s.id).trim();
      const candidateHash = schoolHashMap[id] ?? s.passwordHash;
      const passwordHash = isScryptHash(candidateHash) ? candidateHash.trim() : prevSchoolHashById.get(id) || fallbackHash;
      return {
        id,
        schoolCode: String(s.schoolCode || "").trim(),
        passwordHash,
        name: String(s.name || "").trim(),
        director: String(s.director || "").trim(),
        phone: String(s.phone || "").trim()
      };
    }) : appState.schools;
    const nextJudges = Array.isArray(rawBackup.judges) ? rawBackup.judges.filter((j) => j && typeof j === "object" && String(j.id || "").trim() && String(j.username || "").trim()).map((j) => {
      const id = String(j.id).trim();
      const candidateHash = judgeHashMap[id] ?? j.passwordHash;
      const passwordHash = isScryptHash(candidateHash) ? candidateHash.trim() : prevJudgeHashById.get(id) || fallbackHash;
      return {
        id,
        username: String(j.username || "").trim(),
        passwordHash,
        name: String(j.name || "").trim(),
        position: String(j.position || "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19").trim(),
        competitionId: String(j.competitionId || "comp-1").trim(),
        level: String(j.level || "").trim(),
        photoUrl: normalizeRestoredImageUrl(j.photoUrl, "judges", "jdg"),
        schoolId: String(j.schoolId || "").trim()
      };
    }) : appState.judges;
    const nextManagers = Array.isArray(rawBackup.managers) ? rawBackup.managers.filter((m) => m && typeof m === "object" && String(m.id || "").trim() && String(m.username || "").trim()).map((m) => {
      const id = String(m.id).trim();
      const candidateHash = managerHashMap[id] ?? m.passwordHash;
      const passwordHash = isScryptHash(candidateHash) ? candidateHash.trim() : prevManagerHashById.get(id) || fallbackHash;
      return {
        id,
        username: String(m.username || "").trim(),
        passwordHash,
        name: String(m.name || "").trim(),
        phone: String(m.phone || "").trim()
      };
    }) : appState.managers;
    const nextRegistrars = Array.isArray(rawBackup.registrars) ? rawBackup.registrars.filter((r) => r && typeof r === "object" && String(r.id || "").trim() && String(r.username || "").trim()).map((r) => {
      const id = String(r.id).trim();
      const candidateHash = registrarHashMap[id] ?? r.passwordHash;
      const passwordHash = isScryptHash(candidateHash) ? candidateHash.trim() : prevRegistrarHashById.get(id) || fallbackHash;
      return {
        id,
        username: String(r.username || "").trim(),
        passwordHash,
        name: String(r.name || "").trim(),
        phone: String(r.phone || "").trim()
      };
    }) : appState.registrars;
    const nextRegistrations = Array.isArray(rawBackup.registrations) ? rawBackup.registrations.filter((r) => r && typeof r === "object" && String(r.id || "").trim() && String(r.schoolId || "").trim()).map((r) => ({
      id: String(r.id).trim(),
      schoolId: String(r.schoolId || "").trim(),
      competitionId: String(r.competitionId || "").trim(),
      level: String(r.level || "").trim(),
      students: Array.isArray(r.students) ? r.students.filter((st) => st && typeof st === "object" && String(st.name || "").trim()).map((st) => ({
        name: String(st.name || "").trim(),
        photoUrl: normalizeRestoredImageUrl(st.photoUrl, "students", "stu")
      })) : [],
      coaches: Array.isArray(r.coaches) ? r.coaches.map(
        (co) => typeof co === "string" ? { name: co.trim(), photoUrl: "" } : co && typeof co === "object" ? {
          name: String(co.name || "").trim(),
          photoUrl: normalizeRestoredImageUrl(co.photoUrl, "coaches", "coach")
        } : { name: "", photoUrl: "" }
      ).filter((co) => co.name !== "") : [],
      qualifyingSong: String(r.qualifyingSong || "").trim(),
      finalSong: String(r.finalSong || "").trim()
    })) : appState.registrations;
    const rawBg = rawBackup.backgrounds && typeof rawBackup.backgrounds === "object" ? rawBackup.backgrounds : {};
    const nextBackgrounds = {
      bannerBgUrl: normalizeRestoredImageUrl(rawBg.bannerBgUrl, "backgrounds", "bg"),
      cardLogoUrl: normalizeRestoredImageUrl(rawBg.cardLogoUrl, "backgrounds", "bg"),
      studentCardBgUrl: normalizeRestoredImageUrl(rawBg.studentCardBgUrl, "backgrounds", "bg"),
      coachCardBgUrl: normalizeRestoredImageUrl(rawBg.coachCardBgUrl, "backgrounds", "bg"),
      judgeCardBgUrl: normalizeRestoredImageUrl(rawBg.judgeCardBgUrl, "backgrounds", "bg"),
      certBgUrl: normalizeRestoredImageUrl(rawBg.certBgUrl, "backgrounds", "bg")
    };
    const asPlainObj = (v, fallback = {}) => v && typeof v === "object" && !Array.isArray(v) ? v : fallback;
    appState = {
      adminCredentials: appState.adminCredentials,
      registrationOpen: typeof rawBackup.registrationOpen === "boolean" ? rawBackup.registrationOpen : appState.registrationOpen,
      newsTicker: rawBackup.newsTicker ? mergeNewsTicker(rawBackup.newsTicker) : appState.newsTicker,
      menuPermissions: { ...defaults.menuPermissions, ...asPlainObj(rawBackup.menuPermissions) },
      backgrounds: nextBackgrounds,
      documents: rawBackup.documents ? mergeDocumentsMap(rawBackup.documents) : appState.documents,
      schools: nextSchools,
      judges: nextJudges,
      managers: nextManagers,
      registrars: nextRegistrars,
      schedules: { ...defaults.schedules, ...asPlainObj(rawBackup.schedules) },
      registrations: nextRegistrations,
      scores: asPlainObj(rawBackup.scores, {}),
      scoreCriteriaDetails: asPlainObj(rawBackup.scoreCriteriaDetails, {}),
      roundScores: asPlainObj(rawBackup.roundScores, {}),
      roundScoreCriteriaDetails: asPlainObj(rawBackup.roundScoreCriteriaDetails, {}),
      checkIns: asPlainObj(rawBackup.checkIns, {}),
      evalMeta: asPlainObj(rawBackup.evalMeta, {}),
      absentRegs: asPlainObj(rawBackup.absentRegs, {}),
      recusedJudges: asPlainObj(rawBackup.recusedJudges, {}),
      customCriteriaByComp: Object.keys(asPlainObj(rawBackup.customCriteriaByComp)).length > 0 ? { ...defaults.customCriteriaByComp, ...asPlainObj(rawBackup.customCriteriaByComp) } : defaults.customCriteriaByComp
    };
    saveStore(appState);
    res.json({
      ok: true,
      message: `\u0E01\u0E39\u0E49\u0E04\u0E37\u0E19\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E08\u0E32\u0E01\u0E44\u0E1F\u0E25\u0E4C\u0E2A\u0E33\u0E23\u0E2D\u0E07\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 (\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19 ${nextSchools.length} \u0E41\u0E2B\u0E48\u0E07, \u0E17\u0E35\u0E21\u0E2A\u0E21\u0E31\u0E04\u0E23 ${nextRegistrations.length} \u0E17\u0E35\u0E21, \u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23 ${nextJudges.length} \u0E17\u0E48\u0E32\u0E19)`,
      state: buildClientState(user)
    });
  });
  return router;
}

// src/shared/competitions.ts
var STANDARD_LEVELS = [
  "\u0E1B\u0E23\u0E30\u0E16\u0E21\u0E1B\u0E25\u0E32\u0E22 (\u0E1B.\u0E54-\u0E56)",
  "\u0E21\u0E31\u0E18\u0E22\u0E21\u0E15\u0E49\u0E19 (\u0E21.\u0E51-\u0E53)",
  "\u0E21\u0E31\u0E18\u0E22\u0E21\u0E1B\u0E25\u0E32\u0E22 (\u0E21.\u0E54-\u0E56)"
];
var UNLIMITED_LEVEL = ["\u0E44\u0E21\u0E48\u0E08\u0E33\u0E01\u0E31\u0E14\u0E23\u0E30\u0E14\u0E31\u0E1A"];
var COMPETITIONS = [
  {
    id: "dhamma-lecture",
    order: 1,
    name: "\u0E01\u0E32\u0E23\u0E1A\u0E23\u0E23\u0E22\u0E32\u0E22\u0E18\u0E23\u0E23\u0E21",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27 (\u0E51 \u0E04\u0E19)",
    teamSize: 1,
    levels: STANDARD_LEVELS,
    description: "\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E17\u0E31\u0E01\u0E29\u0E30\u0E01\u0E32\u0E23\u0E16\u0E48\u0E32\u0E22\u0E17\u0E2D\u0E14\u0E2B\u0E25\u0E31\u0E01\u0E18\u0E23\u0E23\u0E21\u0E04\u0E33\u0E2A\u0E2D\u0E19\u0E17\u0E32\u0E07\u0E1E\u0E23\u0E30\u0E1E\u0E38\u0E17\u0E18\u0E28\u0E32\u0E2A\u0E19\u0E32\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E21\u0E35\u0E1B\u0E0F\u0E34\u0E20\u0E32\u0E13\u0E41\u0E25\u0E30\u0E19\u0E48\u0E32\u0E40\u0E25\u0E37\u0E48\u0E2D\u0E21\u0E43\u0E2A",
    accentHex: "#D97706"
  },
  {
    id: "dhamma-storytelling",
    order: 2,
    name: "\u0E01\u0E32\u0E23\u0E40\u0E25\u0E48\u0E32\u0E19\u0E34\u0E17\u0E32\u0E19\u0E18\u0E23\u0E23\u0E21",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27 (\u0E51 \u0E04\u0E19)",
    teamSize: 1,
    levels: STANDARD_LEVELS,
    description: "\u0E19\u0E33\u0E40\u0E2A\u0E19\u0E2D\u0E19\u0E34\u0E17\u0E32\u0E19\u0E0A\u0E32\u0E14\u0E01\u0E2B\u0E23\u0E37\u0E2D\u0E19\u0E34\u0E17\u0E32\u0E19\u0E04\u0E15\u0E34\u0E18\u0E23\u0E23\u0E21\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E1B\u0E25\u0E39\u0E01\u0E1D\u0E31\u0E07\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21\u0E08\u0E23\u0E34\u0E22\u0E18\u0E23\u0E23\u0E21\u0E41\u0E01\u0E48\u0E1C\u0E39\u0E49\u0E1F\u0E31\u0E07",
    accentHex: "#059669"
  },
  {
    id: "lukthung-male",
    order: 3,
    name: "\u0E01\u0E32\u0E23\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21 (\u0E0A\u0E32\u0E22)",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27 (\u0E51 \u0E04\u0E19)",
    teamSize: 1,
    levels: STANDARD_LEVELS,
    requiresSongs: true,
    description: "\u0E02\u0E31\u0E1A\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E40\u0E19\u0E37\u0E49\u0E2D\u0E2B\u0E32\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21 (\u0E1C\u0E39\u0E49\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E15\u0E49\u0E2D\u0E07\u0E23\u0E30\u0E1A\u0E38\u0E40\u0E1E\u0E25\u0E07\u0E23\u0E2D\u0E1A\u0E04\u0E31\u0E14\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E41\u0E25\u0E30\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19)",
    accentHex: "#0284C7"
  },
  {
    id: "lukthung-female",
    order: 4,
    name: "\u0E01\u0E32\u0E23\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21 (\u0E2B\u0E0D\u0E34\u0E07)",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27 (\u0E51 \u0E04\u0E19)",
    teamSize: 1,
    levels: STANDARD_LEVELS,
    requiresSongs: true,
    description: "\u0E02\u0E31\u0E1A\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E40\u0E19\u0E37\u0E49\u0E2D\u0E2B\u0E32\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E04\u0E38\u0E13\u0E18\u0E23\u0E23\u0E21 (\u0E1C\u0E39\u0E49\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E15\u0E49\u0E2D\u0E07\u0E23\u0E30\u0E1A\u0E38\u0E40\u0E1E\u0E25\u0E07\u0E23\u0E2D\u0E1A\u0E04\u0E31\u0E14\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E41\u0E25\u0E30\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19)",
    accentHex: "#DB2777"
  },
  {
    id: "line-drawing",
    order: 5,
    name: "\u0E01\u0E32\u0E23\u0E27\u0E32\u0E14\u0E20\u0E32\u0E1E\u0E25\u0E32\u0E22\u0E40\u0E2A\u0E49\u0E19",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27 (\u0E51 \u0E04\u0E19)",
    teamSize: 1,
    levels: STANDARD_LEVELS,
    description: "\u0E16\u0E48\u0E32\u0E22\u0E17\u0E2D\u0E14\u0E08\u0E34\u0E19\u0E15\u0E19\u0E32\u0E01\u0E32\u0E23\u0E41\u0E25\u0E30\u0E04\u0E15\u0E34\u0E18\u0E23\u0E23\u0E21\u0E27\u0E31\u0E19\u0E21\u0E32\u0E06\u0E1A\u0E39\u0E0A\u0E32\u0E1C\u0E48\u0E32\u0E19\u0E28\u0E34\u0E25\u0E1B\u0E30\u0E01\u0E32\u0E23\u0E27\u0E32\u0E14\u0E20\u0E32\u0E1E\u0E25\u0E32\u0E22\u0E40\u0E2A\u0E49\u0E19\u0E2D\u0E31\u0E19\u0E1B\u0E23\u0E30\u0E13\u0E35\u0E15",
    accentHex: "#7C3AED"
  },
  {
    id: "dhamma-essay",
    order: 6,
    name: "\u0E01\u0E32\u0E23\u0E40\u0E02\u0E35\u0E22\u0E19\u0E40\u0E23\u0E35\u0E22\u0E07\u0E04\u0E27\u0E32\u0E21\u0E41\u0E01\u0E49\u0E01\u0E23\u0E30\u0E17\u0E39\u0E49\u0E18\u0E23\u0E23\u0E21\u0E0A\u0E31\u0E49\u0E19\u0E15\u0E23\u0E35",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27 (\u0E51 \u0E04\u0E19)",
    teamSize: 1,
    levels: STANDARD_LEVELS,
    description: "\u0E40\u0E23\u0E35\u0E22\u0E07\u0E04\u0E27\u0E32\u0E21\u0E2D\u0E18\u0E34\u0E1A\u0E32\u0E22\u0E02\u0E22\u0E32\u0E22\u0E04\u0E27\u0E32\u0E21\u0E1E\u0E38\u0E17\u0E18\u0E28\u0E32\u0E2A\u0E19\u0E2A\u0E38\u0E20\u0E32\u0E29\u0E34\u0E15\u0E41\u0E25\u0E30\u0E01\u0E23\u0E30\u0E17\u0E39\u0E49\u0E18\u0E23\u0E23\u0E21\u0E0A\u0E31\u0E49\u0E19\u0E15\u0E23\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E15\u0E32\u0E21\u0E2B\u0E25\u0E31\u0E01\u0E18\u0E23\u0E23\u0E21",
    accentHex: "#EA580C"
  },
  {
    id: "dhamma-quiz",
    order: 7,
    name: "\u0E15\u0E2D\u0E1A\u0E1B\u0E31\u0E0D\u0E2B\u0E32\u0E18\u0E23\u0E23\u0E21",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E17\u0E35\u0E21\u0E25\u0E30 \u0E52 \u0E04\u0E19",
    teamSize: 2,
    levels: STANDARD_LEVELS,
    description: "\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E04\u0E27\u0E32\u0E21\u0E23\u0E39\u0E49\u0E04\u0E27\u0E32\u0E21\u0E40\u0E02\u0E49\u0E32\u0E43\u0E08\u0E2B\u0E25\u0E31\u0E01\u0E18\u0E23\u0E23\u0E21\u0E04\u0E33\u0E2A\u0E2D\u0E19 \u0E1B\u0E23\u0E30\u0E27\u0E31\u0E15\u0E34\u0E1E\u0E23\u0E30\u0E1E\u0E38\u0E17\u0E18\u0E28\u0E32\u0E2A\u0E19\u0E32 \u0E41\u0E25\u0E30\u0E27\u0E31\u0E19\u0E21\u0E32\u0E06\u0E1A\u0E39\u0E0A\u0E32",
    accentHex: "#0D9488"
  },
  {
    id: "buddhist-ceremony",
    order: 8,
    name: "\u0E01\u0E32\u0E23\u0E01\u0E25\u0E48\u0E32\u0E27\u0E04\u0E33\u0E2D\u0E32\u0E23\u0E32\u0E18\u0E19\u0E32\u0E41\u0E25\u0E30\u0E16\u0E27\u0E32\u0E22\u0E17\u0E32\u0E19\u0E43\u0E19\u0E1E\u0E38\u0E17\u0E18\u0E28\u0E32\u0E2A\u0E19\u0E1E\u0E34\u0E18\u0E35",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E17\u0E35\u0E21\u0E25\u0E30 \u0E55 \u0E04\u0E19",
    teamSize: 5,
    levels: STANDARD_LEVELS,
    description: "\u0E1B\u0E0F\u0E34\u0E1A\u0E31\u0E15\u0E34\u0E28\u0E32\u0E2A\u0E19\u0E1E\u0E34\u0E18\u0E35 \u0E04\u0E33\u0E2D\u0E32\u0E23\u0E32\u0E18\u0E19\u0E32\u0E28\u0E35\u0E25 \u0E2D\u0E32\u0E23\u0E32\u0E18\u0E19\u0E32\u0E18\u0E23\u0E23\u0E21 \u0E2D\u0E32\u0E23\u0E32\u0E18\u0E19\u0E32\u0E1E\u0E23\u0E30\u0E1B\u0E23\u0E34\u0E15\u0E23 \u0E41\u0E25\u0E30\u0E04\u0E33\u0E16\u0E27\u0E32\u0E22\u0E17\u0E32\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07",
    accentHex: "#B45309"
  },
  {
    id: "saraphanya-chanting",
    order: 9,
    name: "\u0E01\u0E32\u0E23\u0E2A\u0E27\u0E14\u0E21\u0E19\u0E15\u0E4C\u0E2B\u0E21\u0E39\u0E48\u0E2A\u0E23\u0E23\u0E40\u0E2A\u0E23\u0E34\u0E0D\u0E1E\u0E23\u0E30\u0E23\u0E31\u0E15\u0E19\u0E15\u0E23\u0E31\u0E22\u0E17\u0E33\u0E19\u0E2D\u0E07\u0E2A\u0E23\u0E20\u0E31\u0E0D\u0E0D\u0E30 (\u0E2B\u0E0D\u0E34\u0E07\u0E25\u0E49\u0E27\u0E19)",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E17\u0E35\u0E21\u0E25\u0E30 \u0E55 \u0E04\u0E19",
    teamSize: 5,
    levels: STANDARD_LEVELS,
    description: "\u0E02\u0E31\u0E1A\u0E23\u0E49\u0E2D\u0E07\u0E2A\u0E27\u0E14\u0E21\u0E19\u0E15\u0E4C\u0E17\u0E33\u0E19\u0E2D\u0E07\u0E2A\u0E23\u0E20\u0E31\u0E0D\u0E0D\u0E30\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E1E\u0E23\u0E35\u0E22\u0E07 \u0E44\u0E1E\u0E40\u0E23\u0E32\u0E30 \u0E41\u0E25\u0E30\u0E2A\u0E33\u0E23\u0E27\u0E21\u0E15\u0E32\u0E21\u0E41\u0E1A\u0E1A\u0E41\u0E1C\u0E19",
    accentHex: "#4F46E5"
  },
  {
    id: "altar-table-7",
    order: 10,
    name: "\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E42\u0E15\u0E4A\u0E30\u0E2B\u0E21\u0E39\u0E48\u0E1A\u0E39\u0E0A\u0E32 \u0E2B\u0E21\u0E39\u0E48 \u0E57",
    typeLabel: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E17\u0E35\u0E21\u0E25\u0E30 \u0E51\u0E50 \u0E04\u0E19",
    teamSize: 10,
    levels: UNLIMITED_LEVEL,
    description: "\u0E08\u0E31\u0E14\u0E15\u0E31\u0E49\u0E07\u0E42\u0E15\u0E4A\u0E30\u0E2B\u0E21\u0E39\u0E48\u0E1A\u0E39\u0E0A\u0E32 \u0E2B\u0E21\u0E39\u0E48 \u0E57 \u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E04\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E2A\u0E31\u0E01\u0E01\u0E32\u0E23\u0E30\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E15\u0E32\u0E21\u0E23\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E1A\u0E41\u0E25\u0E30\u0E2A\u0E27\u0E22\u0E07\u0E32\u0E21",
    accentHex: "#CA8A04"
  }
];
function getCompetitionById(id) {
  return COMPETITIONS.find((c) => c.id === id);
}

// server.ts
import_dotenv.default.config();
var RAW_PORT = process.env.PORT;
var PORT = RAW_PORT ? /^\d+$/.test(RAW_PORT) ? Number(RAW_PORT) : RAW_PORT : 3e3;
var DATA_DIR = import_path2.default.resolve(process.cwd(), "data");
var UPLOADS_DIR = import_path2.default.resolve(DATA_DIR, "uploads");
var DB_FILE = import_path2.default.resolve(DATA_DIR, "db.json");
import_fs2.default.mkdirSync(DATA_DIR, { recursive: true });
import_fs2.default.mkdirSync(UPLOADS_DIR, { recursive: true });
function loadOrCreateSessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16) {
    return process.env.SESSION_SECRET.trim();
  }
  const storeDir = import_path2.default.resolve(DATA_DIR, "store");
  import_fs2.default.mkdirSync(storeDir, { recursive: true });
  const secretFile = import_path2.default.resolve(storeDir, ".session-secret");
  try {
    if (import_fs2.default.existsSync(secretFile)) {
      const existing = import_fs2.default.readFileSync(secretFile, "utf-8").trim();
      if (existing.length >= 32) return existing;
    }
  } catch {
  }
  const generated = import_crypto2.default.randomBytes(32).toString("hex");
  try {
    import_fs2.default.writeFileSync(secretFile, generated, { encoding: "utf-8", mode: 384, flag: "wx" });
    return generated;
  } catch (err) {
    if (err?.code === "EEXIST") {
      try {
        const existing = import_fs2.default.readFileSync(secretFile, "utf-8").trim();
        if (existing.length >= 32) return existing;
      } catch {
      }
    }
  }
  return generated;
}
var SESSION_SECRET = loadOrCreateSessionSecret();
function buildDefaultSchedules() {
  const items = [];
  for (const comp of COMPETITIONS) {
    for (const level of comp.levels) {
      items.push({
        competitionId: comp.id,
        level,
        venue: "",
        dateText: "18 \u0E01\u0E38\u0E21\u0E20\u0E32\u0E1E\u0E31\u0E19\u0E18\u0E4C 2570",
        timeText: "09:00 - 12:00 \u0E19.",
        notes: ""
      });
    }
  }
  return items;
}
function createInitialDb() {
  return {
    settings: {
      registrationOpen: true,
      eventName: "\u0E07\u0E32\u0E19\u0E2A\u0E31\u0E1B\u0E14\u0E32\u0E2B\u0E4C\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E27\u0E31\u0E19\u0E2A\u0E33\u0E04\u0E31\u0E0D\u0E17\u0E32\u0E07\u0E1E\u0E23\u0E30\u0E1E\u0E38\u0E17\u0E18\u0E28\u0E32\u0E2A\u0E19\u0E32 \u0E27\u0E31\u0E19\u0E21\u0E32\u0E06\u0E1A\u0E39\u0E0A\u0E32 \u0E04\u0E23\u0E31\u0E49\u0E07\u0E17\u0E35\u0E48 \u0E51\u0E54",
      eventSubtitle: "\u0E1B\u0E23\u0E30\u0E08\u0E33\u0E1B\u0E35 \u0E52\u0E55\u0E57\u0E50",
      eventDateText: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48 18 \u0E01\u0E38\u0E21\u0E20\u0E32\u0E1E\u0E31\u0E19\u0E18\u0E4C 2570",
      organizerName: "\u0E04\u0E13\u0E30\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E07\u0E32\u0E19\u0E2A\u0E31\u0E1B\u0E14\u0E32\u0E2B\u0E4C\u0E2A\u0E48\u0E07\u0E40\u0E2A\u0E23\u0E34\u0E21\u0E27\u0E31\u0E19\u0E2A\u0E33\u0E04\u0E31\u0E0D\u0E17\u0E32\u0E07\u0E1E\u0E23\u0E30\u0E1E\u0E38\u0E17\u0E18\u0E28\u0E32\u0E2A\u0E19\u0E32 \u0E27\u0E31\u0E19\u0E21\u0E32\u0E06\u0E1A\u0E39\u0E0A\u0E32"
    },
    templates: {},
    schedules: buildDefaultSchedules(),
    schools: [],
    judges: [],
    registrations: [],
    scores: [],
    approvals: []
  };
}
function loadDb() {
  if (!import_fs2.default.existsSync(DB_FILE)) {
    const initial = createInitialDb();
    saveDb(initial);
    return initial;
  }
  try {
    const raw = import_fs2.default.readFileSync(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    const defaults = createInitialDb();
    const existingSchedules = Array.isArray(parsed.schedules) ? parsed.schedules : [];
    const mergedSchedules = defaults.schedules.map((defItem) => {
      const found = existingSchedules.find(
        (s) => s.competitionId === defItem.competitionId && s.level === defItem.level
      );
      return found ? { ...defItem, ...found } : defItem;
    });
    return {
      adminCredentialHash: parsed.adminCredentialHash,
      settings: { ...defaults.settings, ...parsed.settings || {} },
      templates: { ...defaults.templates, ...parsed.templates || {} },
      schedules: mergedSchedules,
      schools: Array.isArray(parsed.schools) ? parsed.schools : [],
      judges: Array.isArray(parsed.judges) ? parsed.judges : [],
      registrations: Array.isArray(parsed.registrations) ? parsed.registrations : [],
      scores: Array.isArray(parsed.scores) ? parsed.scores : [],
      approvals: Array.isArray(parsed.approvals) ? parsed.approvals : []
    };
  } catch {
    const initial = createInitialDb();
    saveDb(initial);
    return initial;
  }
}
function saveDb(state) {
  const tmpFile = `${DB_FILE}.${import_crypto2.default.randomUUID()}.tmp`;
  import_fs2.default.writeFileSync(tmpFile, JSON.stringify(state, null, 2), "utf-8");
  import_fs2.default.renameSync(tmpFile, DB_FILE);
}
var db = loadDb();
function hashPassword(password) {
  const salt = import_crypto2.default.randomBytes(16).toString("hex");
  const hash = import_crypto2.default.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}
function verifyPassword(password, storedHash) {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  try {
    const derived = import_crypto2.default.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, "hex");
    if (derived.length !== original.length) return false;
    return import_crypto2.default.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}
function signToken(user) {
  const payload = {
    user,
    exp: Date.now() + 1e3 * 60 * 60 * 12
    // 12 hours
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const sig = import_crypto2.default.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}
function verifyToken(token) {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = import_crypto2.default.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig, "utf-8");
  const expectedBuf = Buffer.from(expectedSig, "utf-8");
  if (sigBuf.length !== expectedBuf.length || !import_crypto2.default.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8"));
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    return decoded.user;
  } catch {
    return null;
  }
}
function extractUser(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  return verifyToken(token);
}
function attachOptionalAuth(req, _res, next) {
  const user = extractUser(req);
  if (user) req.user = user;
  next();
}
function requireAuth(roles) {
  return (req, res, next) => {
    const user = extractUser(req);
    if (!user) {
      res.status(401).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E01\u0E48\u0E2D\u0E19\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23" });
      return;
    }
    if (roles && !roles.includes(user.role)) {
      res.status(403).json({ error: "\u0E04\u0E38\u0E13\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E40\u0E02\u0E49\u0E32\u0E16\u0E36\u0E07\u0E2A\u0E48\u0E27\u0E19\u0E19\u0E35\u0E49" });
      return;
    }
    req.user = user;
    next();
  };
}
function sanitizeSchool(s) {
  const { passwordHash: _ph, ...rest } = s;
  return rest;
}
function sanitizeJudge(j) {
  const { passwordHash: _ph, ...rest } = j;
  return rest;
}
function enrichRegistration(reg) {
  const school = db.schools.find((s) => s.id === reg.schoolId);
  return {
    ...reg,
    schoolName: school?.schoolName || reg.schoolName || "\u0E44\u0E21\u0E48\u0E23\u0E30\u0E1A\u0E38\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19",
    schoolCode: school?.schoolCode || reg.schoolCode || "",
    directorName: school?.directorName || reg.directorName || ""
  };
}
function isJudgeAssigned(judge, competitionId, level) {
  return judge.assignments.some((a) => a.competitionId === competitionId && a.level === level);
}
function computeRankedResults(competitionId, level, includeIndividualScores) {
  const regs = db.registrations.filter(
    (r) => r.competitionId === competitionId && r.level === level
  );
  const assignedJudges = db.judges.filter((j) => isJudgeAssigned(j, competitionId, level));
  const expectedJudgesCount = assignedJudges.length;
  const entries = regs.map((reg) => {
    const school = db.schools.find((s) => s.id === reg.schoolId);
    const teamScores = db.scores.filter(
      (sc) => sc.registrationId === reg.id && sc.competitionId === competitionId && sc.level === level
    );
    const sum = teamScores.reduce((acc, item) => acc + Number(item.score || 0), 0);
    const finalScore = teamScores.length > 0 ? Number((sum / teamScores.length).toFixed(2)) : 0;
    const studentNames = reg.students.map((st) => st.fullName).filter(Boolean);
    const teamLabel = reg.teamName?.trim() || (studentNames.length === 1 ? studentNames[0] : studentNames.length > 1 ? `${studentNames[0]} \u0E41\u0E25\u0E30\u0E04\u0E13\u0E30 (${studentNames.length} \u0E04\u0E19)` : school?.schoolName || "\u0E44\u0E21\u0E48\u0E23\u0E30\u0E1A\u0E38\u0E0A\u0E37\u0E48\u0E2D");
    const entry = {
      rank: 0,
      registrationId: reg.id,
      schoolId: reg.schoolId,
      schoolName: school?.schoolName || "\u0E44\u0E21\u0E48\u0E23\u0E30\u0E1A\u0E38\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19",
      teamLabel,
      students: reg.students,
      coaches: reg.coaches,
      directorName: school?.directorName || "",
      finalScore,
      judgeScoresCount: teamScores.length,
      expectedJudgesCount
    };
    if (includeIndividualScores) {
      entry.individualScores = teamScores.map((sc) => {
        const j = db.judges.find((jd) => jd.id === sc.judgeId);
        return {
          judgeId: sc.judgeId,
          judgeName: j?.fullName || sc.judgeName || "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23",
          score: sc.score,
          comment: sc.comment
        };
      });
    }
    return entry;
  });
  entries.sort((a, b) => {
    if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
    return b.judgeScoresCount - a.judgeScoresCount;
  });
  entries.forEach((item, idx) => {
    item.rank = idx + 1;
  });
  return entries;
}
function buildSummaries() {
  const summaries = [];
  for (const comp of COMPETITIONS) {
    for (const level of comp.levels) {
      const regs = db.registrations.filter(
        (r) => r.competitionId === comp.id && r.level === level
      );
      const assignedJudges = db.judges.filter((j) => isJudgeAssigned(j, comp.id, level));
      const scoredRegIds = new Set(
        db.scores.filter((sc) => sc.competitionId === comp.id && sc.level === level).map((sc) => sc.registrationId)
      );
      const approval = db.approvals.find(
        (a) => a.competitionId === comp.id && a.level === level
      );
      summaries.push({
        competitionId: comp.id,
        level,
        registeredTeamsCount: regs.length,
        judgesAssignedCount: assignedJudges.length,
        scoredTeamsCount: scoredRegIds.size,
        approved: Boolean(approval?.approved),
        approvedAt: approval?.approvedAt
      });
    }
  }
  return summaries;
}
function isEnvAdminConfigured() {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}
function isAdminClaimed() {
  return isEnvAdminConfigured() || Boolean(db.adminCredentialHash);
}
function startServer() {
  const app = (0, import_express2.default)();
  app.use(import_express2.default.json({ limit: "30mb" }));
  app.get("/uploads/:category/:filename", (req, res) => {
    const category = String(req.params.category || "").trim().toLowerCase();
    if (!UPLOAD_CATEGORIES.includes(category)) {
      res.status(404).end();
      return;
    }
    const safeName = import_path2.default.basename(String(req.params.filename || ""));
    const validPattern = category === "documents" ? /^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp|pdf)$/ : /^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|gif|webp)$/;
    if (!safeName || !validPattern.test(safeName)) {
      res.status(404).end();
      return;
    }
    const catDir = import_path2.default.resolve(UPLOADS_DIR, category);
    const resolved = import_path2.default.resolve(catDir, safeName);
    if (!resolved.startsWith(catDir + import_path2.default.sep) || !import_fs2.default.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.sendFile(resolved);
  });
  app.get("/uploads/:filename", (req, res) => {
    const safeName = import_path2.default.basename(String(req.params.filename || ""));
    if (!safeName || !/^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp)$/.test(safeName)) {
      res.status(404).end();
      return;
    }
    const resolved = import_path2.default.resolve(UPLOADS_DIR, safeName);
    if (!resolved.startsWith(UPLOADS_DIR + import_path2.default.sep) || !import_fs2.default.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.sendFile(resolved);
  });
  app.use(
    "/api/app",
    createAppStoreRouter({
      dataDir: DATA_DIR,
      uploadsDir: UPLOADS_DIR,
      sessionSecret: SESSION_SECRET
    })
  );
  app.get("/api/auth/status", (_req, res) => {
    res.json({
      adminClaimed: isAdminClaimed(),
      envManaged: isEnvAdminConfigured(),
      adminUsername: process.env.ADMIN_USERNAME?.trim() || "admin"
    });
  });
  app.post("/api/auth/admin-setup", (req, res) => {
    if (isAdminClaimed()) {
      res.status(409).json({ error: "\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E16\u0E39\u0E01\u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32\u0E44\u0E27\u0E49\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    const password = typeof req.body?.password === "string" ? req.body.password.trim() : "";
    if (password.length < 6) {
      res.status(400).json({ error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 6 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
      return;
    }
    db.adminCredentialHash = hashPassword(password);
    saveDb(db);
    const adminUsername = process.env.ADMIN_USERNAME?.trim() || "admin";
    const user = {
      role: "admin",
      id: "admin-root",
      username: adminUsername,
      displayName: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A"
    };
    res.json({ token: signToken(user), user });
  });
  app.post("/api/auth/school/register", (req, res) => {
    const schoolCode = typeof req.body?.schoolCode === "string" ? req.body.schoolCode.trim() : "";
    const schoolName = typeof req.body?.schoolName === "string" ? req.body.schoolName.trim() : "";
    const directorName = typeof req.body?.directorName === "string" ? req.body.directorName.trim() : "";
    const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!schoolCode || !schoolName || !directorName || password.length < 4) {
      res.status(400).json({
        error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32 \u0E0A\u0E37\u0E48\u0E2D\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19 \u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E2D\u0E33\u0E19\u0E27\u0E22\u0E01\u0E32\u0E23 \u0E41\u0E25\u0E30\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19 (\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23)"
      });
      return;
    }
    const exists = db.schools.some(
      (s) => s.schoolCode.toLowerCase() === schoolCode.toLowerCase()
    );
    if (exists) {
      res.status(409).json({
        error: "\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32\u0E19\u0E35\u0E49\u0E25\u0E07\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19\u0E41\u0E25\u0E49\u0E27 (\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E43\u0E2B\u0E49\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E25\u0E30 \u0E51 \u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19)"
      });
      return;
    }
    const newSchool = {
      id: `sch_${import_crypto2.default.randomUUID()}`,
      schoolCode,
      schoolName,
      directorName,
      phone,
      passwordHash: hashPassword(password),
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.schools.push(newSchool);
    saveDb(db);
    const user = {
      role: "school",
      id: newSchool.id,
      username: newSchool.schoolCode,
      displayName: newSchool.schoolName,
      schoolId: newSchool.id
    };
    res.status(201).json({
      token: signToken(user),
      user,
      school: sanitizeSchool(newSchool)
    });
  });
  app.post("/api/auth/login", (req, res) => {
    const role = req.body?.role;
    const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!username || !password) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E41\u0E25\u0E30\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19" });
      return;
    }
    if (role === "admin") {
      const expectedAdminUser = process.env.ADMIN_USERNAME?.trim() || "admin";
      if (username !== expectedAdminUser) {
        res.status(401).json({ error: "\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
        return;
      }
      const envPass = process.env.ADMIN_PASSCODE?.trim();
      let valid = false;
      if (envPass) {
        const a = Buffer.from(password, "utf-8");
        const b = Buffer.from(envPass, "utf-8");
        valid = a.length === b.length && import_crypto2.default.timingSafeEqual(a, b);
      } else if (db.adminCredentialHash) {
        valid = verifyPassword(password, db.adminCredentialHash);
      } else {
        res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E04\u0E23\u0E31\u0E49\u0E07\u0E41\u0E23\u0E01\u0E01\u0E48\u0E2D\u0E19\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A" });
        return;
      }
      if (!valid) {
        res.status(401).json({ error: "\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
        return;
      }
      const user = {
        role: "admin",
        id: "admin-root",
        username: expectedAdminUser,
        displayName: "\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A"
      };
      res.json({ token: signToken(user), user });
      return;
    }
    if (role === "school") {
      const school = db.schools.find(
        (s) => s.schoolCode.toLowerCase() === username.toLowerCase()
      );
      if (!school || !verifyPassword(password, school.passwordHash)) {
        res.status(401).json({ error: "\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
        return;
      }
      const user = {
        role: "school",
        id: school.id,
        username: school.schoolCode,
        displayName: school.schoolName,
        schoolId: school.id
      };
      res.json({ token: signToken(user), user, school: sanitizeSchool(school) });
      return;
    }
    if (role === "judge") {
      const judge = db.judges.find(
        (j) => j.username.toLowerCase() === username.toLowerCase()
      );
      if (!judge || !verifyPassword(password, judge.passwordHash)) {
        res.status(401).json({ error: "\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
        return;
      }
      const user = {
        role: "judge",
        id: judge.id,
        username: judge.username,
        displayName: judge.fullName,
        judgeId: judge.id
      };
      res.json({ token: signToken(user), user, judge: sanitizeJudge(judge) });
      return;
    }
    res.status(400).json({ error: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
  });
  app.get("/api/auth/me", requireAuth(), (req, res) => {
    const user = req.user;
    if (user.role === "school") {
      const school = db.schools.find((s) => s.id === user.schoolId);
      if (!school) {
        res.status(401).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19" });
        return;
      }
      res.json({ user, school: sanitizeSchool(school) });
      return;
    }
    if (user.role === "judge") {
      const judge = db.judges.find((j) => j.id === user.judgeId);
      if (!judge) {
        res.status(401).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
        return;
      }
      res.json({ user, judge: sanitizeJudge(judge) });
      return;
    }
    res.json({ user });
  });
  app.get("/api/public/bootstrap", attachOptionalAuth, (req, res) => {
    const summaries = buildSummaries();
    const isAdmin = req.user?.role === "admin";
    const approvedResults = {};
    for (const sum of summaries) {
      if (sum.approved || isAdmin) {
        approvedResults[`${sum.competitionId}__${sum.level}`] = computeRankedResults(
          sum.competitionId,
          sum.level,
          isAdmin
        );
      }
    }
    res.json({
      competitions: COMPETITIONS,
      settings: db.settings,
      templates: db.templates,
      schedules: db.schedules,
      summaries,
      approvedResults,
      totals: {
        totalSchools: db.schools.length,
        totalRegistrations: db.registrations.length,
        totalJudges: db.judges.length
      }
    });
  });
  app.post("/api/upload-photo", requireAuth(), (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === "string" ? req.body.dataUrl : "";
    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({ error: "\u0E23\u0E39\u0E1B\u0E41\u0E1A\u0E1A\u0E44\u0E1F\u0E25\u0E4C\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 (\u0E23\u0E2D\u0E07\u0E23\u0E31\u0E1A PNG, JPG, WebP \u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19)" });
      return;
    }
    const ext = match[1] === "jpeg" ? "jpg" : match[1];
    const buffer = Buffer.from(match[2], "base64");
    if (buffer.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: "\u0E02\u0E19\u0E32\u0E14\u0E44\u0E1F\u0E25\u0E4C\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E\u0E15\u0E49\u0E2D\u0E07\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 4 MB" });
      return;
    }
    const filename = `${import_crypto2.default.randomUUID()}.${ext}`;
    const targetPath = import_path2.default.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + import_path2.default.sep)) {
      res.status(400).json({ error: "\u0E0A\u0E37\u0E48\u0E2D\u0E44\u0E1F\u0E25\u0E4C\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    import_fs2.default.writeFileSync(targetPath, buffer);
    res.json({ url: `/uploads/${filename}` });
  });
  app.get("/api/registrations", requireAuth(), (req, res) => {
    const user = req.user;
    if (user.role === "admin") {
      res.json({
        registrations: db.registrations.map(enrichRegistration),
        schools: db.schools.map(sanitizeSchool)
      });
      return;
    }
    if (user.role === "school") {
      const own = db.registrations.filter((r) => r.schoolId === user.schoolId).map(enrichRegistration);
      res.json({ registrations: own });
      return;
    }
    if (user.role === "judge") {
      const judge = db.judges.find((j) => j.id === user.judgeId);
      if (!judge) {
        res.status(403).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
        return;
      }
      const allowed = db.registrations.filter((r) => isJudgeAssigned(judge, r.competitionId, r.level)).map(enrichRegistration);
      res.json({ registrations: allowed });
      return;
    }
    res.status(403).json({ error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E40\u0E02\u0E49\u0E32\u0E16\u0E36\u0E07" });
  });
  app.post("/api/registrations", requireAuth(["admin", "school"]), (req, res) => {
    const user = req.user;
    if (user.role === "school" && !db.settings.registrationOpen) {
      res.status(403).json({ error: "\u0E02\u0E13\u0E30\u0E19\u0E35\u0E49\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E1B\u0E34\u0E14\u0E23\u0E31\u0E1A\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    const schoolId = user.role === "admin" ? String(req.body?.schoolId || "").trim() : String(user.schoolId || "");
    const school = db.schools.find((s) => s.id === schoolId);
    if (!school) {
      res.status(400).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01" });
      return;
    }
    const competitionId = String(req.body?.competitionId || "").trim();
    const comp = getCompetitionById(competitionId);
    if (!comp) {
      res.status(400).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01" });
      return;
    }
    const level = req.body?.level;
    if (!comp.levels.includes(level)) {
      res.status(400).json({ error: "\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E19\u0E35\u0E49" });
      return;
    }
    const rawStudents = Array.isArray(req.body?.students) ? req.body.students : [];
    const students = rawStudents.slice(0, comp.teamSize).map((st) => ({
      id: st.id || `stu_${import_crypto2.default.randomUUID()}`,
      fullName: String(st.fullName || "").trim(),
      grade: String(st.grade || "").trim(),
      photoUrl: typeof st.photoUrl === "string" ? st.photoUrl.trim() : void 0
    })).filter((st) => st.fullName.length > 0);
    if (students.length === 0) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E23\u0E32\u0E22\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 1 \u0E04\u0E19" });
      return;
    }
    const rawCoaches = Array.isArray(req.body?.coaches) ? req.body.coaches : [];
    const coaches = rawCoaches.map((c) => ({
      id: c.id || `coa_${import_crypto2.default.randomUUID()}`,
      fullName: String(c.fullName || "").trim(),
      position: String(c.position || "\u0E04\u0E23\u0E39\u0E1C\u0E39\u0E49\u0E1D\u0E36\u0E01\u0E2A\u0E2D\u0E19").trim(),
      photoUrl: typeof c.photoUrl === "string" ? c.photoUrl.trim() : void 0
    })).filter((c) => c.fullName.length > 0);
    if (coaches.length === 0) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E0A\u0E37\u0E48\u0E2D\u0E04\u0E23\u0E39\u0E1C\u0E39\u0E49\u0E1D\u0E36\u0E01\u0E2A\u0E2D\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 1 \u0E17\u0E48\u0E32\u0E19" });
      return;
    }
    const preliminarySong = typeof req.body?.preliminarySong === "string" ? req.body.preliminarySong.trim() : "";
    const finalSong = typeof req.body?.finalSong === "string" ? req.body.finalSong.trim() : "";
    if (comp.requiresSongs && (!preliminarySong || !finalSong)) {
      res.status(400).json({
        error: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E1B\u0E23\u0E30\u0E01\u0E27\u0E14\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E2F \u0E15\u0E49\u0E2D\u0E07\u0E23\u0E30\u0E1A\u0E38\u0E17\u0E31\u0E49\u0E07\u0E0A\u0E37\u0E48\u0E2D\u0E40\u0E1E\u0E25\u0E07\u0E23\u0E2D\u0E1A\u0E04\u0E31\u0E14\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E41\u0E25\u0E30\u0E0A\u0E37\u0E48\u0E2D\u0E40\u0E1E\u0E25\u0E07\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19"
      });
      return;
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const newReg = {
      id: `reg_${import_crypto2.default.randomUUID()}`,
      schoolId: school.id,
      competitionId: comp.id,
      level,
      teamName: typeof req.body?.teamName === "string" ? req.body.teamName.trim() : "",
      students,
      coaches,
      preliminarySong: comp.requiresSongs ? preliminarySong : void 0,
      finalSong: comp.requiresSongs ? finalSong : void 0,
      createdAt: now,
      updatedAt: now
    };
    db.registrations.push(newReg);
    saveDb(db);
    res.status(201).json({ registration: enrichRegistration(newReg) });
  });
  app.put("/api/registrations/:id", requireAuth(["admin", "school"]), (req, res) => {
    const user = req.user;
    const idx = db.registrations.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23" });
      return;
    }
    const existing = db.registrations[idx];
    if (user.role === "school") {
      if (existing.schoolId !== user.schoolId) {
        res.status(403).json({ error: "\u0E04\u0E38\u0E13\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E41\u0E01\u0E49\u0E44\u0E02\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E14\u0E49\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E02\u0E2D\u0E07\u0E15\u0E19\u0E40\u0E2D\u0E07\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" });
        return;
      }
      if (!db.settings.registrationOpen) {
        res.status(403).json({ error: "\u0E02\u0E13\u0E30\u0E19\u0E35\u0E49\u0E1B\u0E34\u0E14\u0E23\u0E31\u0E1A\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E41\u0E01\u0E49\u0E44\u0E02\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E44\u0E14\u0E49" });
        return;
      }
    }
    const competitionId = String(req.body?.competitionId || existing.competitionId).trim();
    const comp = getCompetitionById(competitionId);
    if (!comp) {
      res.status(400).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
      return;
    }
    const level = req.body?.level || existing.level;
    if (!comp.levels.includes(level)) {
      res.status(400).json({ error: "\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E19\u0E35\u0E49" });
      return;
    }
    const rawStudents = Array.isArray(req.body?.students) ? req.body.students : existing.students;
    const students = rawStudents.slice(0, comp.teamSize).map((st) => ({
      id: st.id || `stu_${import_crypto2.default.randomUUID()}`,
      fullName: String(st.fullName || "").trim(),
      grade: String(st.grade || "").trim(),
      photoUrl: typeof st.photoUrl === "string" ? st.photoUrl.trim() : void 0
    })).filter((st) => st.fullName.length > 0);
    if (students.length === 0) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E23\u0E32\u0E22\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 1 \u0E04\u0E19" });
      return;
    }
    const rawCoaches = Array.isArray(req.body?.coaches) ? req.body.coaches : existing.coaches;
    const coaches = rawCoaches.map((c) => ({
      id: c.id || `coa_${import_crypto2.default.randomUUID()}`,
      fullName: String(c.fullName || "").trim(),
      position: String(c.position || "\u0E04\u0E23\u0E39\u0E1C\u0E39\u0E49\u0E1D\u0E36\u0E01\u0E2A\u0E2D\u0E19").trim(),
      photoUrl: typeof c.photoUrl === "string" ? c.photoUrl.trim() : void 0
    })).filter((c) => c.fullName.length > 0);
    if (coaches.length === 0) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E0A\u0E37\u0E48\u0E2D\u0E04\u0E23\u0E39\u0E1C\u0E39\u0E49\u0E1D\u0E36\u0E01\u0E2A\u0E2D\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 1 \u0E17\u0E48\u0E32\u0E19" });
      return;
    }
    const preliminarySong = typeof req.body?.preliminarySong === "string" ? req.body.preliminarySong.trim() : existing.preliminarySong || "";
    const finalSong = typeof req.body?.finalSong === "string" ? req.body.finalSong.trim() : existing.finalSong || "";
    if (comp.requiresSongs && (!preliminarySong || !finalSong)) {
      res.status(400).json({
        error: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E1B\u0E23\u0E30\u0E01\u0E27\u0E14\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E44\u0E17\u0E22\u0E25\u0E39\u0E01\u0E17\u0E38\u0E48\u0E07\u0E2F \u0E15\u0E49\u0E2D\u0E07\u0E23\u0E30\u0E1A\u0E38\u0E17\u0E31\u0E49\u0E07\u0E40\u0E1E\u0E25\u0E07\u0E23\u0E2D\u0E1A\u0E04\u0E31\u0E14\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E41\u0E25\u0E30\u0E40\u0E1E\u0E25\u0E07\u0E23\u0E2D\u0E1A\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19"
      });
      return;
    }
    const updated = {
      ...existing,
      competitionId: comp.id,
      level,
      teamName: typeof req.body?.teamName === "string" ? req.body.teamName.trim() : existing.teamName,
      students,
      coaches,
      preliminarySong: comp.requiresSongs ? preliminarySong : void 0,
      finalSong: comp.requiresSongs ? finalSong : void 0,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.registrations[idx] = updated;
    saveDb(db);
    res.json({ registration: enrichRegistration(updated) });
  });
  app.delete("/api/registrations/:id", requireAuth(["admin", "school"]), (req, res) => {
    const user = req.user;
    const idx = db.registrations.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23" });
      return;
    }
    const existing = db.registrations[idx];
    if (user.role === "school") {
      if (existing.schoolId !== user.schoolId) {
        res.status(403).json({ error: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E25\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E02\u0E2D\u0E07\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E2D\u0E37\u0E48\u0E19" });
        return;
      }
      if (!db.settings.registrationOpen) {
        res.status(403).json({ error: "\u0E02\u0E13\u0E30\u0E19\u0E35\u0E49\u0E1B\u0E34\u0E14\u0E23\u0E31\u0E1A\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E25\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2A\u0E21\u0E31\u0E04\u0E23\u0E44\u0E14\u0E49" });
        return;
      }
    }
    db.registrations.splice(idx, 1);
    db.scores = db.scores.filter((sc) => sc.registrationId !== existing.id);
    saveDb(db);
    res.json({ ok: true });
  });
  app.put("/api/school/profile", requireAuth(["school"]), (req, res) => {
    const user = req.user;
    const idx = db.schools.findIndex((s) => s.id === user.schoolId);
    if (idx === -1) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19" });
      return;
    }
    const school = db.schools[idx];
    const schoolName = typeof req.body?.schoolName === "string" ? req.body.schoolName.trim() : school.schoolName;
    const directorName = typeof req.body?.directorName === "string" ? req.body.directorName.trim() : school.directorName;
    const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : school.phone;
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    if (!schoolName || !directorName) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E0A\u0E37\u0E48\u0E2D\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E41\u0E25\u0E30\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E2D\u0E33\u0E19\u0E27\u0E22\u0E01\u0E32\u0E23" });
      return;
    }
    school.schoolName = schoolName;
    school.directorName = directorName;
    school.phone = phone;
    if (newPassword.length > 0) {
      if (newPassword.length < 4) {
        res.status(400).json({ error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E43\u0E2B\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
        return;
      }
      school.passwordHash = hashPassword(newPassword);
    }
    db.schools[idx] = school;
    saveDb(db);
    res.json({ school: sanitizeSchool(school) });
  });
  app.get("/api/admin/schools", requireAuth(["admin"]), (_req, res) => {
    res.json({ schools: db.schools.map(sanitizeSchool) });
  });
  app.post("/api/admin/schools", requireAuth(["admin"]), (req, res) => {
    const schoolCode = typeof req.body?.schoolCode === "string" ? req.body.schoolCode.trim() : "";
    const schoolName = typeof req.body?.schoolName === "string" ? req.body.schoolName.trim() : "";
    const directorName = typeof req.body?.directorName === "string" ? req.body.directorName.trim() : "";
    const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!schoolCode || !schoolName || !directorName || password.length < 4) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32 \u0E0A\u0E37\u0E48\u0E2D\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19 \u0E1C\u0E39\u0E49\u0E2D\u0E33\u0E19\u0E27\u0E22\u0E01\u0E32\u0E23 \u0E41\u0E25\u0E30\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19 (\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23)" });
      return;
    }
    if (db.schools.some((s) => s.schoolCode.toLowerCase() === schoolCode.toLowerCase())) {
      res.status(409).json({ error: "\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32\u0E19\u0E35\u0E49\u0E21\u0E35\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    const school = {
      id: `sch_${import_crypto2.default.randomUUID()}`,
      schoolCode,
      schoolName,
      directorName,
      phone,
      passwordHash: hashPassword(password),
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.schools.push(school);
    saveDb(db);
    res.status(201).json({ school: sanitizeSchool(school) });
  });
  app.put("/api/admin/schools/:id", requireAuth(["admin"]), (req, res) => {
    const idx = db.schools.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19" });
      return;
    }
    const existing = db.schools[idx];
    const schoolCode = typeof req.body?.schoolCode === "string" ? req.body.schoolCode.trim() : existing.schoolCode;
    const schoolName = typeof req.body?.schoolName === "string" ? req.body.schoolName.trim() : existing.schoolName;
    const directorName = typeof req.body?.directorName === "string" ? req.body.directorName.trim() : existing.directorName;
    const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : existing.phone;
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    if (!schoolCode || !schoolName || !directorName) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A\u0E16\u0E49\u0E27\u0E19" });
      return;
    }
    const dup = db.schools.some(
      (s) => s.id !== existing.id && s.schoolCode.toLowerCase() === schoolCode.toLowerCase()
    );
    if (dup) {
      res.status(409).json({ error: "\u0E23\u0E2B\u0E31\u0E2A\u0E2A\u0E16\u0E32\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32\u0E19\u0E35\u0E49\u0E0B\u0E49\u0E33\u0E01\u0E31\u0E1A\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E2D\u0E37\u0E48\u0E19" });
      return;
    }
    existing.schoolCode = schoolCode;
    existing.schoolName = schoolName;
    existing.directorName = directorName;
    existing.phone = phone;
    if (newPassword.length > 0) {
      if (newPassword.length < 4) {
        res.status(400).json({ error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
        return;
      }
      existing.passwordHash = hashPassword(newPassword);
    }
    db.schools[idx] = existing;
    saveDb(db);
    res.json({ school: sanitizeSchool(existing) });
  });
  app.delete("/api/admin/schools/:id", requireAuth(["admin"]), (req, res) => {
    const idx = db.schools.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19" });
      return;
    }
    const removedId = db.schools[idx].id;
    db.schools.splice(idx, 1);
    const removedRegIds = new Set(
      db.registrations.filter((r) => r.schoolId === removedId).map((r) => r.id)
    );
    db.registrations = db.registrations.filter((r) => r.schoolId !== removedId);
    db.scores = db.scores.filter((sc) => !removedRegIds.has(sc.registrationId));
    saveDb(db);
    res.json({ ok: true });
  });
  app.get("/api/judges", requireAuth(["admin", "judge"]), (req, res) => {
    const user = req.user;
    if (user.role === "admin") {
      res.json({ judges: db.judges.map(sanitizeJudge) });
      return;
    }
    const own = db.judges.find((j) => j.id === user.judgeId);
    if (!own) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    res.json({ judges: [sanitizeJudge(own)] });
  });
  app.put("/api/judge/photo", requireAuth(["judge", "admin"]), (req, res) => {
    const user = req.user;
    const targetId = user.role === "admin" ? String(req.body?.judgeId || "") : String(user.judgeId || "");
    const idx = db.judges.findIndex((j) => j.id === targetId);
    if (idx === -1) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    db.judges[idx].photoUrl = typeof req.body?.photoUrl === "string" ? req.body.photoUrl.trim() : "";
    saveDb(db);
    res.json({ judge: sanitizeJudge(db.judges[idx]) });
  });
  app.post("/api/admin/judges", requireAuth(["admin"]), (req, res) => {
    const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
    const fullName = typeof req.body?.fullName === "string" ? req.body.fullName.trim() : "";
    const position = typeof req.body?.position === "string" ? req.body.position.trim() : "";
    const photoUrl = typeof req.body?.photoUrl === "string" ? req.body.photoUrl.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const assignments = Array.isArray(req.body?.assignments) ? req.body.assignments.filter(
      (a) => getCompetitionById(a.competitionId)?.levels.includes(a.level)
    ) : [];
    if (!username || !fullName || password.length < 4) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49 \u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23 \u0E41\u0E25\u0E30\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19 (\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23)" });
      return;
    }
    if (db.judges.some((j) => j.username.toLowerCase() === username.toLowerCase())) {
      res.status(409).json({ error: "\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E19\u0E35\u0E49\u0E21\u0E35\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E25\u0E49\u0E27" });
      return;
    }
    const newJudge = {
      id: `jdg_${import_crypto2.default.randomUUID()}`,
      username,
      fullName,
      position: position || "\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19",
      photoUrl: photoUrl || void 0,
      assignments,
      passwordHash: hashPassword(password),
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.judges.push(newJudge);
    saveDb(db);
    res.status(201).json({ judge: sanitizeJudge(newJudge) });
  });
  app.put("/api/admin/judges/:id", requireAuth(["admin"]), (req, res) => {
    const idx = db.judges.findIndex((j) => j.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    const existing = db.judges[idx];
    const username = typeof req.body?.username === "string" ? req.body.username.trim() : existing.username;
    const fullName = typeof req.body?.fullName === "string" ? req.body.fullName.trim() : existing.fullName;
    const position = typeof req.body?.position === "string" ? req.body.position.trim() : existing.position;
    const photoUrl = typeof req.body?.photoUrl === "string" ? req.body.photoUrl.trim() : existing.photoUrl;
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    const assignments = Array.isArray(req.body?.assignments) ? req.body.assignments.filter(
      (a) => getCompetitionById(a.competitionId)?.levels.includes(a.level)
    ) : existing.assignments;
    if (!username || !fullName) {
      res.status(400).json({ error: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E41\u0E25\u0E30\u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    if (db.judges.some(
      (j) => j.id !== existing.id && j.username.toLowerCase() === username.toLowerCase()
    )) {
      res.status(409).json({ error: "\u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23\u0E0B\u0E49\u0E33\u0E01\u0E31\u0E1A\u0E17\u0E48\u0E32\u0E19\u0E2D\u0E37\u0E48\u0E19" });
      return;
    }
    existing.username = username;
    existing.fullName = fullName;
    existing.position = position;
    existing.photoUrl = photoUrl;
    existing.assignments = assignments;
    if (newPassword.length > 0) {
      if (newPassword.length < 4) {
        res.status(400).json({ error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 4 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
        return;
      }
      existing.passwordHash = hashPassword(newPassword);
    }
    db.judges[idx] = existing;
    saveDb(db);
    res.json({ judge: sanitizeJudge(existing) });
  });
  app.delete("/api/admin/judges/:id", requireAuth(["admin"]), (req, res) => {
    const idx = db.judges.findIndex((j) => j.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    const removedId = db.judges[idx].id;
    db.judges.splice(idx, 1);
    db.scores = db.scores.filter((sc) => sc.judgeId !== removedId);
    saveDb(db);
    res.json({ ok: true });
  });
  app.put("/api/admin/settings", requireAuth(["admin"]), (req, res) => {
    if (req.body?.settings && typeof req.body.settings === "object") {
      const s = req.body.settings;
      db.settings = {
        registrationOpen: typeof s.registrationOpen === "boolean" ? s.registrationOpen : db.settings.registrationOpen,
        eventName: typeof s.eventName === "string" && s.eventName.trim() ? s.eventName.trim() : db.settings.eventName,
        eventSubtitle: typeof s.eventSubtitle === "string" ? s.eventSubtitle.trim() : db.settings.eventSubtitle,
        eventDateText: typeof s.eventDateText === "string" && s.eventDateText.trim() ? s.eventDateText.trim() : db.settings.eventDateText,
        organizerName: typeof s.organizerName === "string" ? s.organizerName.trim() : db.settings.organizerName
      };
    }
    if (req.body?.templates && typeof req.body.templates === "object") {
      const t = req.body.templates;
      db.templates = {
        contestantCardBg: t.contestantCardBg !== void 0 ? String(t.contestantCardBg || "") : db.templates.contestantCardBg,
        coachCardBg: t.coachCardBg !== void 0 ? String(t.coachCardBg || "") : db.templates.coachCardBg,
        judgeCardBg: t.judgeCardBg !== void 0 ? String(t.judgeCardBg || "") : db.templates.judgeCardBg,
        judgeCertBg: t.judgeCertBg !== void 0 ? String(t.judgeCertBg || "") : db.templates.judgeCertBg,
        participantCertBg: t.participantCertBg !== void 0 ? String(t.participantCertBg || "") : db.templates.participantCertBg
      };
    }
    saveDb(db);
    res.json({ settings: db.settings, templates: db.templates });
  });
  app.put("/api/admin/password", requireAuth(["admin"]), (req, res) => {
    if (isEnvAdminConfigured()) {
      res.status(400).json({
        error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E16\u0E39\u0E01\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E44\u0E27\u0E49\u0E1C\u0E48\u0E32\u0E19\u0E15\u0E31\u0E27\u0E41\u0E1B\u0E23\u0E2A\u0E20\u0E32\u0E1E\u0E41\u0E27\u0E14\u0E25\u0E49\u0E2D\u0E21 ADMIN_PASSCODE \u0E01\u0E23\u0E38\u0E13\u0E32\u0E41\u0E01\u0E49\u0E44\u0E02\u0E43\u0E19\u0E2B\u0E19\u0E49\u0E32 Settings -> Secrets"
      });
      return;
    }
    const currentPassword = typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword.trim() : "";
    if (!db.adminCredentialHash || !verifyPassword(currentPassword, db.adminCredentialHash)) {
      res.status(401).json({ error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E40\u0E14\u0E34\u0E21\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({ error: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E43\u0E2B\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 6 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23" });
      return;
    }
    db.adminCredentialHash = hashPassword(newPassword);
    saveDb(db);
    res.json({ ok: true });
  });
  app.put("/api/admin/schedules", requireAuth(["admin"]), (req, res) => {
    const items = Array.isArray(req.body?.schedules) ? req.body.schedules : [req.body];
    for (const item of items) {
      if (!item?.competitionId || !item?.level) continue;
      const idx = db.schedules.findIndex(
        (s) => s.competitionId === item.competitionId && s.level === item.level
      );
      if (idx !== -1) {
        db.schedules[idx] = {
          competitionId: item.competitionId,
          level: item.level,
          venue: typeof item.venue === "string" ? item.venue.trim() : db.schedules[idx].venue,
          dateText: typeof item.dateText === "string" ? item.dateText.trim() : db.schedules[idx].dateText,
          timeText: typeof item.timeText === "string" ? item.timeText.trim() : db.schedules[idx].timeText,
          notes: typeof item.notes === "string" ? item.notes.trim() : db.schedules[idx].notes
        };
      }
    }
    saveDb(db);
    res.json({ schedules: db.schedules });
  });
  app.get("/api/judge/scores", requireAuth(["judge"]), (req, res) => {
    const judgeId = req.user.judgeId;
    const ownScores = db.scores.filter((sc) => sc.judgeId === judgeId);
    res.json({ scores: ownScores });
  });
  app.post("/api/judge/scores", requireAuth(["judge"]), (req, res) => {
    const judgeId = req.user.judgeId;
    const judge = db.judges.find((j) => j.id === judgeId);
    if (!judge) {
      res.status(403).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E23\u0E23\u0E21\u0E01\u0E32\u0E23" });
      return;
    }
    const registrationId = String(req.body?.registrationId || "").trim();
    const reg = db.registrations.find((r) => r.id === registrationId);
    if (!reg) {
      res.status(404).json({ error: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E17\u0E35\u0E21\u0E1C\u0E39\u0E49\u0E40\u0E02\u0E49\u0E32\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19" });
      return;
    }
    if (!isJudgeAssigned(judge, reg.competitionId, reg.level)) {
      res.status(403).json({ error: "\u0E17\u0E48\u0E32\u0E19\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E23\u0E31\u0E1A\u0E21\u0E2D\u0E1A\u0E2B\u0E21\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E41\u0E25\u0E30\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E19\u0E35\u0E49" });
      return;
    }
    const score = Number(req.body?.score);
    if (Number.isNaN(score) || score < 0 || score > 100) {
      res.status(400).json({ error: "\u0E04\u0E30\u0E41\u0E19\u0E19\u0E15\u0E49\u0E2D\u0E07\u0E2D\u0E22\u0E39\u0E48\u0E23\u0E30\u0E2B\u0E27\u0E48\u0E32\u0E07 0 \u0E16\u0E36\u0E07 100 \u0E04\u0E30\u0E41\u0E19\u0E19" });
      return;
    }
    const comment = typeof req.body?.comment === "string" ? req.body.comment.trim() : "";
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const idx = db.scores.findIndex(
      (sc) => sc.registrationId === reg.id && sc.judgeId === judge.id && sc.competitionId === reg.competitionId && sc.level === reg.level
    );
    if (idx !== -1) {
      db.scores[idx] = {
        ...db.scores[idx],
        score: Number(score.toFixed(2)),
        comment,
        judgeName: judge.fullName,
        updatedAt: now
      };
    } else {
      db.scores.push({
        id: `scr_${import_crypto2.default.randomUUID()}`,
        registrationId: reg.id,
        competitionId: reg.competitionId,
        level: reg.level,
        judgeId: judge.id,
        judgeName: judge.fullName,
        score: Number(score.toFixed(2)),
        comment,
        updatedAt: now
      });
    }
    saveDb(db);
    res.json({ ok: true });
  });
  app.get("/api/results", attachOptionalAuth, (req, res) => {
    const competitionId = String(req.query?.competitionId || "");
    const level = String(req.query?.level || "");
    const isAdmin = req.user?.role === "admin";
    const approval = db.approvals.find(
      (a) => a.competitionId === competitionId && a.level === level
    );
    const approved = Boolean(approval?.approved);
    if (!approved && !isAdmin) {
      res.json({
        approved: false,
        results: []
      });
      return;
    }
    const results = computeRankedResults(competitionId, level, isAdmin);
    res.json({
      approved,
      approvedAt: approval?.approvedAt,
      results
    });
  });
  app.put("/api/admin/results/approve", requireAuth(["admin"]), (req, res) => {
    const competitionId = String(req.body?.competitionId || "").trim();
    const level = req.body?.level;
    const approved = Boolean(req.body?.approved);
    const comp = getCompetitionById(competitionId);
    if (!comp || !comp.levels.includes(level)) {
      res.status(400).json({ error: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E02\u0E48\u0E07\u0E02\u0E31\u0E19\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E0A\u0E31\u0E49\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" });
      return;
    }
    const idx = db.approvals.findIndex(
      (a) => a.competitionId === competitionId && a.level === level
    );
    const record = {
      competitionId,
      level,
      approved,
      approvedAt: approved ? (/* @__PURE__ */ new Date()).toISOString() : void 0
    };
    if (idx !== -1) {
      db.approvals[idx] = record;
    } else {
      db.approvals.push(record);
    }
    saveDb(db);
    res.json({ approval: record, summaries: buildSummaries() });
  });
  const distDir = import_path2.default.resolve(process.cwd(), "dist");
  const hasBuiltDist = import_fs2.default.existsSync(import_path2.default.resolve(distDir, "index.html"));
  const isPassenger = Boolean(
    process.env.IN_PASSENGER || process.env.PASSENGER_APP_ENV || process.env.PASSENGER_BASE_URI
  );
  const isDevLifecycle = (process.env.npm_lifecycle_event === "dev" || process.env.NODE_ENV === "development") && !isPassenger;
  const isProductionMode = isPassenger || process.env.NODE_ENV === "production" || !isDevLifecycle && hasBuiltDist;
  const listenApp = () => {
    const onListening = () => {
      console.log(
        `Makha Bucha Competition Server running on ${typeof PORT === "number" ? `http://localhost:${PORT}` : PORT}`
      );
    };
    if (typeof PORT === "number") {
      return app.listen(PORT, "0.0.0.0", onListening);
    }
    return app.listen(PORT, onListening);
  };
  if (!isProductionMode) {
    import("vite").then(
      ({ createServer: createViteServer }) => createViteServer({
        server: { middlewareMode: true },
        appType: "spa"
      })
    ).then((vite) => {
      app.use(vite.middlewares);
      listenApp();
    }).catch((err) => {
      console.error("Failed to start Vite dev server:", err);
      process.exit(1);
    });
    return null;
  }
  app.use(
    import_express2.default.static(distDir, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith(".js") || filePath.endsWith(".mjs")) {
          res.setHeader("Content-Type", "application/javascript; charset=utf-8");
        } else if (filePath.endsWith(".css")) {
          res.setHeader("Content-Type", "text/css; charset=utf-8");
        } else if (filePath.endsWith(".wasm")) {
          res.setHeader("Content-Type", "application/wasm");
        } else if (filePath.endsWith(".svg")) {
          res.setHeader("Content-Type", "image/svg+xml");
        } else if (filePath.endsWith(".json")) {
          res.setHeader("Content-Type", "application/json; charset=utf-8");
        }
      }
    })
  );
  app.get("*", (_req, res) => {
    const indexFile = import_path2.default.resolve(distDir, "index.html");
    if (!import_fs2.default.existsSync(indexFile)) {
      res.status(503).type("html").send(
        '<!doctype html><html lang="th"><meta charset="utf-8"><body style="font-family:sans-serif;padding:32px;line-height:1.7"><h2>\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49 Build \u0E2B\u0E19\u0E49\u0E32\u0E40\u0E27\u0E47\u0E1A (dist/index.html)</h2><p>\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E31\u0E19\u0E04\u0E33\u0E2A\u0E31\u0E48\u0E07 <code>npm run build</code> \u0E43\u0E19 Plesk \u0E2B\u0E23\u0E37\u0E2D\u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C \u0E41\u0E25\u0E49\u0E27\u0E01\u0E14 Restart App \u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07</p></body></html>'
      );
      return;
    }
    res.sendFile(indexFile);
  });
  return listenApp();
}
var server_default = startServer();
