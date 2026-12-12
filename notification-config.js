/**
 * Central configuration for the Paper Plane Notification component.
 * Update values here (or pass overrides to `notify(config)` from an admin dashboard)
 * without touching the component implementation.
 */
window.notificationConfig = {
  title: "Run these commands",
  commands: ["whoami", "email", "cat resume", "execute"],
  speed: 5, // 1 (slowest) to 10 (fastest) typing speed
  startDelayMs: 450,
  showOnce: false, // true = play once per browser session
};
