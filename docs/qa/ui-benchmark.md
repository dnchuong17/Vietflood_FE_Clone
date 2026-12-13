# VietFlood usability benchmark

## River Atlas / Ant Design detail pass

Run `npm run test:e2e -- tests/e2e/ui-benchmark.spec.ts`. Compared 30a87a3 with the filter layout patch on the same synthetic Chromium fixtures. For each theme, `details.json` records landing, sign-in and admin reports at 360/390 × 800 and 768/991/992/1023/1024/1440 × 900. Output includes `<width>-cuu-tro.png` and drawer captures. Verify the card/table switch at 992, sidebar at 1024, keyboard opening, details link visibility and Escape focus return. The final checks also measure placeholder text against input space.

Pixels needed to bring the bottom of each target above fixed navigation (not user timing). Both themes matched:

| Target | Before | After |
| --- | ---: | ---: |
| Admin Apply, 360×800 | 175 | 0 |
| Admin Apply, 390×800 | 95 | 0 |
| Relief first report heading, 390×1000 | 96 | 0 |
| Admin first report heading below analytics, 390×1000 | 2663 | 2505 |

The admin shortcut still skips analytics. All 48 final route/width/theme checks passed. The separate 12 initial-screen samples measured 424 control instances per run, counting Ant pickers and selects by their outer targets; none below 44×44. Zero confirmed axe contrast failures; 12 inconclusive observations on the status selector and chart labels (Hồ Chí Minh, 8). This is not a full accessibility audit.

## Earlier TidyGlyph baseline

Run `npm run test:e2e -- tests/e2e/ui-benchmark.spec.ts` with the locked dependencies. Each project writes metrics.json and screenshots under test-results. Baseline: the TidyGlyph working tree before this pass. Local production build, synthetic reports, Chromium, reduced motion, 390×1000 and 1440×1000, both themes. This measures layout, not user speed or accessibility conformance.

Minimum downward CSS pixels to reveal the bottom of the task or first report heading above the fixed navigation. Same measurements in both themes.

| Task | 390 before → after | 1440 before → after |
|---|---:|---:|
| Landing map link | 0 → 0 | 0 → 0 |
| Relief Apply | 181 → 0 | 0 → 0 |
| Admin Apply | 201 → 0 | 0 → 0 |
| Relief first report | 426 → 193 | 0 → 0 |
| Admin first report | 2936 → 2675 | 1210 → 1173 |

The first report still sits below analysis for administrators. Xem danh sách jumps to the results and transfers keyboard focus. Enter activation exposed the first heading above bottom navigation for both roles in every project. Shorter phones may still require scrolling.

Across 12 route/role/theme/size observations, 92 of 336 enabled rendered controls were below the 44×44 CSS px design target before, versus 0 of 344 after. These are repeated observations, not distinct components or WCAG violations. Includes offscreen links, buttons, inputs, selects and textareas; excludes disabled controls, hidden controls, negative tabindex and the normally hidden skip link. Measures initial state, not open menus.

Axe color-contrast reported zero confirmed failures in both runs. Inconclusive observations rose from 12 to 16: three SVG map labels per public page and two desktop chart labels per admin theme now in view. Review those against their rendered backgrounds manually. Do not interpret this as full contrast coverage.
