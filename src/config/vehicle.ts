/**
 * Vehicle reference values shared by the simulation and the dashboard.
 * PROVISIONAL placeholders — replace with the team's engine / car figures.
 */
export const IDLE_RPM = 2200;
export const MAX_GEAR = 6;
/** Speed (km/h) reached at max RPM in each gear; index 0 = neutral. */
export const GEAR_TOP_KMH = [0, 52, 72, 90, 106, 120, 132];
export const MAX_BOOST = 1.5; // bar gauge
export const MIN_BOOST = -0.55; // bar gauge (closed throttle)
export const H2_CAPACITY_KG = 2.0;
export const AMBIENT_C = 24;
