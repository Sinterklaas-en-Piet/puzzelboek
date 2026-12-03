// Puzzle types. Each returns { render(area), check() } where check() gives true, a hint string, or null (no verdict).
import { pickOne } from "./pickone.js";
import { spotMissing } from "./spot.js";
import { testimony } from "./testimony.js";
import { hiddenObjects } from "./hidden.js";
import { seating } from "./seating.js";
import { podcast } from "./podcast.js";
import { parking } from "./parking.js";
import { order } from "./order.js";

export const PUZZLES = { pickOne, spotMissing, testimony, hiddenObjects, seating, podcast, parking, order };
