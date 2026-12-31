---
name: citeria
version: 0.1
tokens-source: apps/frontend/src/styles.scss
breakpoints-source: apps/frontend/src/styles/_breakpoints.scss
ui-library: "@angular/material ^22.2 (Material 3)"
icons: Material Symbols Outlined via <mat-icon>

themes:
  default: saved choice, else prefers-color-scheme, else dark (inline script in index.html)
  switch: data-theme on <html> via ThemeService
  dark: graphite
  light: green-gray (not white)

colors:
  primary: --color-primary              # filled buttons, active nav/tab, links on hover
  primary-hover: --color-primary-hover
  on-primary: --color-on-primary
  secondary: --color-secondary          # Material slider and button-toggle only
  background: --color-background
  surface: --color-surface              # cards, panels, header, sidebar
  surface-muted: --color-surface-muted  # hover on nav items, avatar placeholder
  text: --color-text
  text-soft: --color-text-soft          # ledes, secondary copy
  text-muted: --color-text-muted        # captions, hints, inactive nav
  border: --color-border                # control outlines
  border-soft: --color-border-soft      # dividers
  border-strong: --color-border-strong  # outline on hover
  focus-ring: --color-focus-ring
  status: --color-{success|danger|warning|info} + -soft
  status-solid: --color-{success|danger|warning|info}-solid / --color-on-solid  # destructive confirm button (danger, warning) and snackbar fill

booking-status:                         # provisional
  PENDING: warning
  AWAITING_PAYMENT: info
  CONFIRMED: success
  COMPLETED: neutral                    # surface-muted bg, text-soft
  CANCELLED / REJECTED / EXPIRED: neutral, text-muted

typography:
  font-family: --font-family-sans       # Inter 400/500/600/700
  scale:                                # role: size / weight / line-height / letter-spacing
    display: --font-size-display / 600 / --line-height-display / --letter-spacing-display  # home hero only
    headline: --font-size-headline / 600 / --line-height-display / --letter-spacing-display  # .page-title, marketing section titles
    work-page-title: --font-size-30 / 600 / --line-height-heading / --letter-spacing-heading  # provisional
    section-title: --font-size-20 / 600 / --line-height-heading / --letter-spacing-heading
    list-item-title: --font-size-16 / 600 / --line-height-normal   # booking card title
    lede: --font-size-18 / 400 / --line-height-relaxed
    body: --font-size-16 / 400 / --line-height-normal
    ui: --font-size-14 / 500              # buttons, nav, labels, fields, selects
    caption: --font-size-12 / 400         # hints, footnotes, badges (500)
  weights: 400 text, 500 controls and nav, 600 headings, 700 brand name only

spacing: --space-{4,6,8,12,16,20,24,32,40,48,64,80,96}   # 6 only for icon-to-label gaps
radius: --radius-{8,12,24,full}
border-width: --border-width-{1,2,4}    # 1 outlines/dividers, 2 focus and active underline, 4 slider track
shadow: --shadow-bar (header, sidebar), --shadow-overlay (snackbar, menu, dialog, floating demo card)
icon-size: --icon-size-{20,24,48,72}
breakpoints: { 600px, 960px, 1280px }   # bp.up() only, mobile-first

components:
  button-primary: { use: 'matButton="filled"', radius: full, height: 40px, large: .btn-lg 48px (auth forms) }
  button-secondary: { use: 'matButton="outlined"' }
  button-tertiary: { use: 'matButton="text"' }
  icon-button: { use: matIconButton, requires: aria-label }
  button-icon: { use: 'leading mat-icon on action buttons of work pages', busy: 'spinner replaces the icon', none: 'dialogs, auth forms, home page' }
  button-danger: { use: DialogService confirm, accept: --color-danger-solid }
  states: hover, focus-visible, disabled, busy (mat-progress-spinner inside the button, button disabled)
  input: { use: 'mat-form-field appearance outline', height: 48px, text: 14px, radius: 12 }
  filter-field: { height: 40px, radius: 24 }             # catalog filter bar
  filter-toggle: { use: 'outlined round icon button (tune), @include filter-toggle.styles', place: 'right of the search field, or right of the filter summary when there is no search', shown: below 600px only, behavior: 'opens the other filters in rows below', applied: 'icon and outline in --color-primary, aria-label "Filters, applied"' }
  filter-summary: { use: 'My bookings below 600px: applied dates and status as 14px text, clear icon button when filters are set, filter-toggle, calendar button', calendar: 'filter-toggle style, opens the range picker with touchUi' }
  card: { bg: surface, radius: 24, padding: --space-24, form-padding: --space-32, border: none, shadow: none }
  inset-panel: { radius: 12, padding: --space-24 }       # e.g. danger zone inside a card
  service-groups: { use: 'one card per state (Active, Inactive) with identical styles', header: 'section-title + count, one-line explanation below', items: 'no status badges', inactive: 'card is rendered only when it has items' }
  count: { use: 'number next to a heading', radius: full, size: '28px with 14px text next to a section title, 40px with 20px text next to a page title', bg: 'surface-muted on cards, surface on the page', text: --color-text-soft }
  inline-notice: { use: 'icon + one sentence inside a card', bg: status -soft, text: status color, radius: 12, padding: --space-12 --space-16 }
  demo-banner: { use: 'strip above page content for demo accounts', bg: --color-info-soft, text: --color-text 14px, icon: --color-info, action: 'one outlined button, below the text under 960px' }
  demo-entry: { use: 'button[appDemoTrigger], opens the demo dialog with a client/specialist choice-toggle', home hero: 'outlined button next to the primary one, guests only', login and register: 'text line "Just looking around? Try the demo"' }
  login-page: { use: 'one centered auth-card, max 440px, brand and section-title inside the card', also: forgot password }
  switch-row: { use: 'mat-slide-toggle + label', below 960px: 'label left, toggle right, controls in a full-width row below', from 960px: 'toggle and label left, controls right', off: 'controls are hidden, no status text', divider: --color-border-soft, off-state: 'outline and handle --color-text-muted (3:1 contrast)' }
  badge: { bg: status -soft, text: status color, radius: full, font: 12px / 500 }
  dialog: { use: DialogService + MatDialog, radius: 24 }
  form-dialog: { use: 'MatDialog with a feature component', width: 'min(36rem, 100vw - 2rem)', actions: 'text Cancel + one filled submit' }
  snackbar: { use: SnackbarService, variants: 'success, error, warning, info', fill: 'solid --color-{status}-solid with --color-on-solid text, no border' }
  tabs: { active: --color-primary text + 2px inset underline }
  faq: { use: 'mat-accordion displayMode="flat" inside a card', shadow: none, divider: --color-border-soft, question: 16px / 500, answer: '14px text-soft, aligned with the question' }
  choice-toggle: { use: 'mat-button-toggle-group + @include choice-toggle.styles', option: { height: 44px, radius: 12 }, selected: 'primary 8% tint + 1px primary outline' }  # single choice: account type, day, time
  nav-header: guests and marketing pages
  nav-sidebar: { signed-in pages, width: 280px, collapsed: 80px, item: 48px high, radius full, active: 'surface-muted bg, --color-primary icon', below 600px: 'fixed bottom bar, full width, height --bottom-nav-height (56px), icons only (aria-label carries the name), 3 items: Find specialists (client) or My services (specialist), My bookings, User settings (person icon, not the avatar), active icon in --color-primary' }
  mobile-actions: { use: 'mat-nav-list in a surface card (radius 24) under the settings card: theme, Help, Logout', item: '48px, leading 24px icon in --color-text-muted, Logout icon in --color-danger', shown: below 600px only, reason: 'these controls are not in the bottom bar' }
  avatar-controls: { use: 'outlined button with a camera icon ("Upload photo", or "Change" when a photo is set) + danger icon button to remove, hint below', layout: 'to the right of the photo, under it from 1280px', visibility: always }
  loading: { list: mat-progress-bar 3px above content, stale content opacity 0.55 }
  empty-error-state: { card, padding: --space-48, centered icon + text + one action }
  booking-card: { use: 'li in a ul, one per appointment', bg: surface, radius: 24, padding: --space-24, content: 'heading row (title + status badge, wraps), meta rows with 20px icons (person, event), optional caption, price-duration + actions (the actions block is rendered only when there are actions)', date: 'EEE, d MMM · HH:mm–HH:mm, year only when not current', layout: 'column below 960px: a --color-border-soft 1px line, then price left and duration right, then full-width actions; from 960px a row with details on the left (meta items in one line) and price-duration + actions on the right', badge: booking-status tone, actions: 'one filled primary action, the rest outlined' }
  nav-badge: { bg: --color-primary, text: --color-on-primary, size: --icon-size-20, radius: full, font: 12px / 500, use: 'count of items waiting for the user, hidden at 0', collapsed sidebar: 'absolute on the icon corner' }
  date-range: { use: 'mat-date-range-input + mat-date-range-picker inside a filter-field, below 600px a calendar button (see filter-summary)', behavior: 'one click on a day filters by that day, a second click completes a range; opens on click of the field or the icon', display: 'd MMM y via provideAppDateAdapter() and MAT_DATE_FORMATS (shared/util/app-date-adapter.ts)', separator: em dash, start and end share the field width equally, empty: no placeholder }
  table: { use: card list, mat-table is not used until a screen needs sortable columns }
  paginator: { use: mat-paginator, below 600px: 'one row: outlined round previous/next buttons at the edges, range label centered, page size hidden', from 600px: 'page size on the left, range label and buttons on the right' }
  price-duration: { style: 'price and duration share size, 600 weight and --color-text', price: 'currency pipe with the offering currency (€35.00)', duration: '20px schedule icon + "60 min"', size: 'catalog card 20px below 600px, 16px above; service lists 16px', layout: 'catalog card below 600px: price left, duration right, above a full-width button; My services and booking-card below 960px: the same row above full-width actions', gap-to-button: '--space-16 when the button is below' }
---

## Rules
- Read every value from `tokens-source`; reference tokens by name, never by their value.
- Name new tokens by pixel value (`--space-28`) or by role when fluid (`--font-size-headline`).
- Build UI from Angular Material first; write a custom widget only when Material has no equivalent.
- Customize Material through `--mat-*` tokens; global overrides go in `styles.scss`, local ones on the component host class.
- One `filled` button per form or card; everything else is `outlined` or `text`.
- Destructive actions always go through `DialogService` confirmation.
- Show errors with `SnackbarService` unless the error belongs to a form field (`mat-error`).
- Status is never shown by color alone: badges carry text.
- Use `.page-title` / `.page-lede` for page headings instead of re-declaring their styles.
- Put component dimensions (avatar, sidebar, grid tracks) in a local custom property, e.g. `--avatar-size`.
- Tints are `color-mix(in srgb, var(--color-x) N%, var(--color-surface))`, never a new hex.
- Reuse a pattern from another feature by extracting it to `shared/components/` on its second use.
- List filters on phones: filters are hidden behind `filter-toggle`, next to the search field or to `filter-summary`; the date range opens from its own calendar button. From `bp.up(600px)` all filters are visible in one auto-fit grid.
- Clickable card: the title is the link and its `::after` covers the card (`position: absolute; inset: 0`); other controls in the card sit above it with `position: relative`. On hover the title turns `--color-primary`; the focus ring outlines the whole card via `:has(:focus-visible)`.
- Changing the page of a list scrolls to the top of the list instantly, without smooth scrolling.

## Don'ts
- No hex, rgb or named colors outside `tokens-source`.
- No px literals for spacing, font-size, radius, border, shadow or icon size in component SCSS.
- No `max-width` media queries; no breakpoint values other than those in `breakpoints`.
- No `max-width: 100%` on Material's fixed-size SVGs (`mat-select` arrow, `mat-expansion-panel` indicator): exclude them from the global `svg` reset in `styles.scss`.
- No `::ng-deep`, `!important`, inline `style` for visuals, or `.mdc-*` overrides in components.
- No shadows on cards or static surfaces; gradients only as a photo scrim or a line pattern, never as a fill.
- No `--color-secondary` in custom components.
- No font weight 700 outside the brand name; no letter-spacing on text below 20px.
- No trailing period in headings.
- Do not edit this file; propose changes under "Предлагаю добавить в DESIGN.md".

## Responsive
- Base styles target phones (< 600px): single column, header nav wraps under the brand row, signed-in pages get a bottom bar and bottom padding equal to `--bottom-nav-height`.
- `bp.up(600px)`: two-column forms, inline header nav, page padding switches to `--page-gutter`, the bottom bar turns into the side bar.
- `bp.up(960px)`: split layouts (hero, register photo), tables, horizontal danger zones.
- Action pages (specialist profile + booking): one column below 960px with the action panel after the info; from `bp.up(960px)` two columns, the right one fixed (`--booking-width: 400px`) and `position: sticky`.
- `bp.up(1280px)`: side column layouts (profile avatar column), three-column forms.
- Page container: `width: min(100%, var(--page-width))` with `--page-gutter` inline padding.
- List pages with a paginator use `--space-24` bottom padding below 600px and `--space-80` from `bp.up(600px)`.
- The home hero, including the calendar board, fits the first screen on laptops, tablets and most phones: row height and vertical padding scale with `svh`, and the user's booking is always fully visible. The board shows 4 hours on phones and 5 from `bp.up(600px)`.
- Raw `@media` is allowed only for `hover`, `prefers-reduced-motion` and `max-height`.

## Accessibility
- Contrast: WCAG AA, 4.5:1 for text, 3:1 for controls and focus indicators, in both themes.
- Every custom interactive element gets `:focus-visible` with `outline: var(--focus-ring-width) solid var(--color-focus-ring)` and `outline-offset: var(--focus-ring-offset)`; use a negative offset inside clipped containers.
- Touch targets are at least 44×44px.
- Icon-only buttons need `aria-label`; decorative `mat-icon` gets `aria-hidden="true"`.
- Disable animations and transitions under `prefers-reduced-motion: reduce`.

## Code conventions
- Tokens: `apps/frontend/src/styles.scss` (`:root` for light, `:root[data-theme='dark']` overrides).
- Breakpoints: `@use 'breakpoints' as bp;` then `@include bp.up(960px) { ... }`.
- Global Material config and shared classes (`.btn-block`, `.btn-lg`, `.app-snack-bar--*`): `styles.scss`.
- Page-level shared styles: `apps/frontend/src/styles/_page.scss`, `auth-page.scss`; mixins are in `_choice-toggle.scss` and `_filter-toggle.scss`.
- Shared UI: `shared/components/` (brand), `shared/dialogs/` (confirm-dialog), `shared/layout/` (header, footer, sidebar, layouts).
- Services: `DialogService`, `SnackbarService`, `ThemeService` in `shared/services/`.
- Component SCSS holds layout only: grid/flex, placement and token references.

## Open questions
- Work-page title (30px) size is provisional until the specialist cabinet exists.
- Booking status colors are provisional.
- Unused color tokens: `--color-overlay`, `--color-sidebar`, `--color-text-disabled`, `--color-danger-hover`. Keep or remove.
