# Design system contract

Preserve the Skulpt system, not its fitness domain. Reuse original Unistyles tokens (4-point spacing scale, neutral palettes, existing radii, font sizes/weights and dark/light themes), Inter assets, typography, primitive layout, base buttons, field controls, sheet components, menu shell and editor container/header/save button. The four medical tabs use the original menu styling and accessibility labels. New medical components are compositions of these primitives. Avoid a second theme, hardcoded colors, arbitrary radii, bespoke controls, decorative dashboards or duplicate editors.

The original editor components remain in src/screens/editor/components for reuse. Date fields now use the OS time-format preference instead of the fitness user profile. Sheet controls no longer invoke a store-review gate. Medical input controls must retain original source documents and support cancellation, confirmation and validation. Match original interaction patterns but test them with longer medical strings, large text, screen readers and keyboard/sheet behavior.

No final app icon, accent palette changes or new brand identity are specified in this slice. Compare screenshots on actual devices before design sign-off.
