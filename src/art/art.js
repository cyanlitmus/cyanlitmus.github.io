// 美術資產集的進入點
import { startFeatures } from "../js/runtime.js";
import { initLogoDownloads } from "./logo-export.js";
import { initStatusFilter } from "./status-filter.js";

startFeatures([initStatusFilter, initLogoDownloads]);
