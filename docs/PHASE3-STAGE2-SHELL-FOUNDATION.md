# Cloudmine Phase 3 — Stage 2 Shell & Design Foundation

Status: initial implementation on `phase-3/stage-2-shell-design-system`.

## Approved foundation applied

- Seven-destination navigation: Home, Forecast, Maps, Insights, Saved Locations, Alerts, and Settings.
- Desktop uses a collapsible sidebar.
- Mobile uses Home, Forecast, Maps, Saved, and More; Insights, Alerts, and Settings sit inside More.
- Dark surfaces use balanced charcoal/graphite tones with a restrained teal functional accent. Light-theme tokens are defined for the later Settings implementation.
- Manrope is used for display typography and Inter for interface/body typography.
- Spacing tokens use 4px increments.
- Glass/translucent surfaces are limited to navigation and the mobile dock; weather cards remain readable solid surfaces.
- The current mark and wordmark are a provisional Stage 2 identity treatment, not final brand approval.

## Architecture boundaries

- The shared shell is presentation/navigation only. It does not fetch weather data.
- Existing GeoNames forecast routes and the new PSGC directory routes retain their current server-side data contracts.
- Existing home and weather content is retained while the new shell is introduced; deeper Home and Forecast redesign remains Stage 3.
- Saved Locations and Settings are route shells only; persistence and preference behavior are Stage 4.
- Insights and Alerts are route shells only; data-derived charts and official-source alert links are Stage 5.
- Maps remains an explanatory route shell. No map SDK, map tiles, provider, API key, or map network request is introduced; maps require the later licensing/quota/accessibility review.
- Loading, error-recovery, and not-found states are provided at the app level.
- Reduced-motion preferences are respected by the shell's animations.

## Stage 2 verification

CI must pass lint, TypeScript, unit tests, Production build, dependency audit, and build-boundary checks. The Preview must be READY and checked on desktop and mobile before Stage 2 is closed. No PR merge, Production deployment, or Vercel setting change is included in this stage.
