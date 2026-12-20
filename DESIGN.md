---
version: alpha
name: VietFlood Skylearn
description: Sky-blue, legible public flood reporting with compact staff workflows.
colors:
  primary: "#1D4ED8"
  primary-foreground: "#FFFFFF"
  background: "#FFFFFF"
  surface: "#FFFFFF"
  foreground: "#0F172A"
  muted-foreground: "#334155"
  border: "#E2E8F0"
  dark-background: "#0B1220"
  dark-surface: "#162238"
  dark-foreground: "#F8FAFC"
  dark-muted-foreground: "#CBD5E1"
  dark-primary: "#93C5FD"
  dark-primary-foreground: "#0F172A"
typography:
  title:
    fontFamily: Hubot Sans
    fontSize: 2rem
    fontWeight: 700
    lineHeight: 1.35
  section:
    fontFamily: Hubot Sans
    fontSize: 1rem
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: Atkinson Hyperlegible
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.6
rounded:
  sm: 8px
  md: 12px
  lg: 16px
  card: 20px
  panel: 28px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.lg}"
    height: 56px
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
  surface:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.card}"
  secondary-text:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted-foreground}"
  dark-page:
    backgroundColor: "{colors.dark-background}"
    textColor: "{colors.dark-foreground}"
  dark-surface:
    backgroundColor: "{colors.dark-surface}"
    textColor: "{colors.dark-foreground}"
  dark-secondary-text:
    backgroundColor: "{colors.dark-surface}"
    textColor: "{colors.dark-muted-foreground}"
  dark-button-primary:
    backgroundColor: "{colors.dark-primary}"
    textColor: "{colors.dark-primary-foreground}"
---

## Overview

A shared visual language for the existing VietFlood web and native apps. Retain the blue identity and all working operational behavior. Layout is task-first: find a location/report, assess severity and recency, then choose one clear next action. This is enhancement of a functioning app, not a mockup or replacement product.

Source guidance: `evondev/evondevKit`, `skills/ui-ux`, revision `9c03553222592e433f88429a19f831f0707dbf8f`. Apply its task-first hierarchy, restrained flat surfaces, consistent controls and complete states. The user chose direct implementation without wireframes. Preserve accessibility and real application functionality where upstream examples/preferences differ. Do not run unreviewed upstream scripts.

## Colors

Use the existing semantic token system, synchronized to the normative palette above for shared surfaces/text/brand. Emergency, warning, success and AI/unverified states retain distinct semantic colors and text labels; they are not decorative competing accents. Never make an urgent state neutral merely to achieve a one-accent aesthetic. Ensure normal text contrast at least 4.5:1 and meaningful controls/focus indicators at least 3:1 against adjacent surfaces. Measure rendered combinations in both themes, including muted and disabled states where actionable information remains.

## Web task hierarchy

TidyGlyph v3.0.0 (`396891640a8ed7594a96f716cf3cc4fc13a07221`): lead residents to the field map before sign-in, with one explicitly illustrative diagram. Mark current destinations by shape as well as color. For coordinators, group related counts on one surface and keep filter actions together. Preserve the existing motion budget and reduced-motion behavior.

## Skylearn on VietFlood

Use Sky for emphasis, Sky Deep for white-label buttons and links, Leaf for progress, and Coral for error accents with dark text. Sun is not an action color. Avoid rewards or celebrations in emergency flows. Keep public actions at 56px and the primary hero action at 64px where space permits. The river artwork is schematic: do not imply a live sensor feed. Keep applied filters visible independently of draft edits. Preserve 44px staff controls and test 360px wrapping.

## Typography

Use self-hosted Atkinson Hyperlegible for web text, Hubot Sans for headings and Be Vietnam Pro for missing Vietnamese glyphs. Keep Mulish on native. Use a restrained title/section/body/caption hierarchy, not oversized dashboard hero headings. Native body text is 15–16pt, page titles 22–24pt, section labels 16–18pt; support font scaling. Do not truncate critical location/severity content or Vietnamese diacritics. Use tabular figures for comparative operational metrics where appropriate.

## Layout

Staff work from a collapsible side menu on wide screens. Residents start from the map. On phones, keep the main destinations accessible at the bottom. Use compact summary cards instead of a horizontally squeezed report table. Keep report filtering explicit and calendar dates local to Vietnam. Use the detail drawer for a quick look and keep the permanent detail link.

Ant owns control fills, status tags, field borders, notifications, selection states and surfaces. Tailwind controls responsive composition, spacing, type scale and accessible focus. Use the shared card for legacy composed bodies; direct Ant cards keep their native padding.

Use 4/8/16/24/32 spacing steps, 16px narrow gutters and 24px desktop section padding. Screen headers pair a compact title and useful description with one prominent action. Related records belong in coherent rows or grids rather than a card around every label. Keep controls in logical reading/focus order; filters wrap cleanly and preserve draft/apply/reset semantics. At narrow widths, rearrange content before shrinking it or relying on horizontal scrolling. Only genuinely wide data tables may scroll within a labelled container.

On web the shared vocabulary is `.workspace-header`, `.workspace-title`, `.workspace-description`, `.workspace-section`, `.workspace-toolbar` and `.workspace-stack`. Foundation CSS owns these classes; screen components reuse them. Keep existing operations classes compatible while removing decorative gradients and heavy elevation. Native uses existing theme tokens and components, not CSS/DOM facsimiles.

## Elevation & Depth

Prefer opaque theme surfaces, subtle boundaries and whitespace. Remove decorative gradients, repeated glows and raised panels. Allow soft elevation for interactive feature cards and dialogs; map layers keep the separation needed for readability. Do not remove informative severity edges or focus indicators.

## Shapes

Use 12px inputs, 16px actions, 20px cards and 28px panels. Avatars and status dots remain circular. Native targets are at least 44pt, normally 48pt for important actions. Do not reduce hit areas to make dense layouts fit.

## Components

Use Ant Design through `src/components/ui` for shared controls and directly for specialized overlays. Keep visible controls separate from hidden native form mirrors. File pickers remain native for device access; Leaflet, Windy and Recharts own their specialized rendering. Keep Next links, headings, landmarks, and accessible listbox semantics. Reduced motion must use zero transition duration so popup position measurements are synchronous.

Use Ant Design 6.7.3 on web through the shared components, Vietnamese ConfigProvider and Next.js style registry and the existing React Native/NativeWind primitives on mobile. Keep props and variants backward compatible. Use one deliberate high-emphasis action in a local task group; do not globally reinterpret `default` button behavior without auditing consumers. Secondary actions are legible outlined or ghost controls with visible hover/pressed states. Destructive actions remain clearly identified and confirmed where already required.

Forms retain labels, required markers, inline validation, passwords, address picker semantics and submission rules. Pending, disabled, empty, error/retry, success and no-results states are real states, not invented data. Dialogs retain accessible names, focus containment and return focus. Preserve keyboard focus on buttons, links and tabs even if upstream styling examples remove it. Respect reduced motion; avoid animating layout or content on each tab switch.

Chat keeps provenance, service limitations and collection/review boundaries readable. GPS/photos remain device-only until explicit confirmation. Do not reconstruct executable proposals or lost attachments from historical prose. Navigation preserves routes, role guards and feature flags. No new backend capabilities, tracking permissions or authentication providers are implied by a UI change.

## Do's and Don'ts

- Do preserve the already implemented Vietnam address picker and every legacy/manual fallback rule.
- Do exercise both cold light/dark loads and live theme transitions, long Vietnamese strings, narrow widths, keyboard use and native large text.
- Do test against intercepted browser APIs and isolated localhost native fixtures; label synthetic data honestly.
- Do not send real reports, confirmations, GPS/photos, account edits or role changes during UI QA.
- Do not replace handlers with placeholders, hide failures, fabricate metrics, remove content or add nonfunctional actions.
- Keep baseline changes intact. No commit, push or deployment is part of this task.
