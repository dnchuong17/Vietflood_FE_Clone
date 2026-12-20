---
version: alpha
name: VietFlood Ant Design V6
description: Native Ant Design controls with Vietnamese text and the existing operational flows.
colors:
  primary: "#1677ff"
  primary-foreground: "#ffffff"
  background: "#f5f5f5"
  surface: "#ffffff"
  foreground: "rgba(0,0,0,0.88)"
  muted-foreground: "rgba(0,0,0,0.65)"
  border: "#d9d9d9"
  dark-background: "#000000"
  dark-surface: "#141414"
  dark-foreground: "rgba(255,255,255,0.85)"
  dark-primary: "#1668dc"
typography:
  title:
    fontFamily: Be Vietnam Pro
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 1.333
  body:
    fontFamily: Be Vietnam Pro
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.5715
rounded:
  sm: 4px
  md: 6px
  lg: 8px
spacing:
  sm: 8px
  md: 16px
  lg: 24px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.md}"
    height: 32px
  surface:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
  dark-page:
    backgroundColor: "{colors.dark-background}"
    textColor: "{colors.dark-foreground}"
---

## Overview

Use Ant Design 6.7.3's native defaultAlgorithm/darkAlgorithm, Vietnamese locale and self-hosted Be Vietnam Pro. The installed algorithms, not this summary, are authoritative for component states. No Skylearn skin, custom component palette, rounded-button rules or forced heights. Keep the public iPhone showcase and separate map/sign-in actions.

## Colors

`src/components/theme/ant-provider.tsx` overrides only fontFamily and reduced-motion behavior. `src/app/globals.css` exposes algorithm-matched fallbacks for content outside Ant. Ant owns all component hover, disabled, status, border and selection colors. Native blue and light warning tag colors have known small-text AA exceptions: record these explicitly rather than claiming full WCAG compliance or secretly changing the native palette.

## Typography

Use Be Vietnam Pro throughout, loaded locally. Default controls and body use Ant's 14px scale, small/medium/large control heights 24/32/40px. Use Typography for card headings and descriptions. Keep Vietnamese labels, long addresses and validation text readable without truncating essential information.

## Layout

Retain responsive composition with Tailwind: staff sidebar, native Table on desktop, report cards on mobile, wrapping filters, keyboard focus and fixed navigation clearance. Layout CSS may constrain popup width, wrap unusually long labels and preserve scroller heights; it must not reskin Ant components. Native adapters in `src/components/ui` only map legacy props, refs and composed children to Ant.

## Elevation & Depth

Use native Card, Modal, Drawer, Menu and notification presentation. No global `.ant-*` rules for shadows, radii, typography or control heights. Decorative river artwork is confined to the landing hero, not operational panels.

## Shapes

Use Ant defaults: base radius 6px and large radius 8px. Do not inject Skylearn pills or tactile button shadows.

## Components

Buttons, inputs, checkboxes, switches, selectors, cards, tabs, dropdown menus, alerts and feedback use Ant. Card composition maps to native title/body slots. Specialized maps/charts remain Leaflet, Windy and Recharts. File/date device inputs and the Vietnam address search retain their specialized contracts, including SSR/native form mirrors and manual fallback.

## Do's and Don'ts

- Preserve authentication, role guards, API callbacks, report visibility, draft/apply/reset filters, device evidence consent and direct report links.
- Keep the existing address picker, diacritic search, cached/manual values and offline retry paths. Do not let empty error popups cover recovery actions.
- Keep file inputs uncontrolled native elements. Never assign a nonempty value through a component input abstraction.
- Test light/dark, 320px mobile through desktop, keyboard navigation and reduced motion against synthetic local fixtures. Do not send real reports or collect live GPS/photos during QA.
- Baseline code edits are unrelated to this visual migration; preserve them separately. Do not commit or push without the user's explicit authorization for the current task.
