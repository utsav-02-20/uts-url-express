# MASTER UI DEVELOPMENT PROMPT — CRUMS
## Build a Complete, Production-Quality URL Shortener SaaS Interface

Act as a senior UI/UX designer, frontend architect, and experienced SaaS product engineer.

Your task is to design and implement the **entire frontend UI for CRUMS**, a modern URL-shortening and link analytics platform.

Build a complete, polished, responsive, production-quality application. Do not create just a landing page or a static dashboard mockup. Every page, component, navigation item, interaction, form, dropdown, dialog, table, chart, empty state, and responsive layout must be thoughtfully designed and implemented.

The visual inspiration should come from **Vercel, Linear, and Stripe dashboards**, but CRUMS must have its own recognizable identity.

---

# 1. PRODUCT IDENTITY AND BRANDING

Product name: **CRUMS**

Product category: URL Shortener + Link Management + Analytics SaaS.

Tagline:

"Short links. Clear insights."

Brand personality:
- Minimal.
- Professional.
- Developer-focused.
- Trustworthy.
- Elegant.
- Fast.
- Modern.

Branding requirements:

1. Use CRUMS as the official product name everywhere.
2. Create a simple geometric logo mark that works with the CRUMS wordmark.
3. Keep the logo monochromatic.
4. Use the same logo across the landing page, authentication pages, dashboard, sidebar, and favicon.
5. Do not use AI-themed visual elements.
6. Avoid unnecessary illustrations, decorative gradients, and excessive animations.
7. The application should look like a real premium SaaS product, not a college project or generic admin template.

---

# 2. DESIGN PHILOSOPHY

Follow a Vercel-inspired design system.

The interface must prioritize:
- Clarity over decoration.
- Functionality over visual effects.
- Consistent spacing.
- Strong typography hierarchy.
- Clean layouts.
- Precise alignment.
- Minimal borders.
- Subtle hover states.
- Excellent readability.

STRICT DESIGN RULES:

- No gradients.
- No neon colors.
- No purple-blue AI color schemes.
- No glassmorphism.
- No excessive shadows.
- No random colorful cards.
- No unnecessary animations.
- No excessive rounded corners.
- No inconsistent typography.
- No mixing multiple design languages.
- No oversized decorative icons.
- No unnecessary empty space.

Every component must follow the same design system.

The result should feel similar in quality to Vercel's developer dashboard.

---

# 3. COLOR SYSTEM

Implement two complete themes: LIGHT and DARK.

Both themes must have exactly the same layout and component structure.

## Light Theme

- Main background: #FFFFFF
- Secondary background: #FAFAFA
- Card background: #FFFFFF
- Sidebar background: #FFFFFF
- Primary text: #171717
- Secondary text: #737373
- Muted text: #A3A3A3
- Border: #E5E5E5
- Primary button: #171717
- Primary button text: #FFFFFF
- Hover background: #F5F5F5
- Input background: #FFFFFF

## Dark Theme

- Main background: #000000
- Secondary background: #0A0A0A
- Card background: #111111
- Sidebar background: #080808
- Primary text: #EDEDED
- Secondary text: #A1A1A1
- Muted text: #737373
- Border: #262626
- Primary button: #EDEDED
- Primary button text: #171717
- Hover background: #1A1A1A
- Input background: #111111

Use semantic CSS variables so all components automatically adapt to the active theme.

Do not hardcode theme-specific colors throughout individual components.

Use color only when necessary to communicate meaningful states:
- Success: muted green.
- Error: restrained red.
- Warning: subtle amber.
- Informational: neutral grey.

Do not introduce colorful charts or decorative color variations.

---

# 4. TYPOGRAPHY SYSTEM

Use **Inter** as the only font family.

Font weights:
- 400: Regular body text.
- 500: Navigation, labels, buttons.
- 600: Headings and important values.

Typography guidelines:

- Page title: 28–32px.
- Section title: 16–18px.
- Card heading: 14–16px.
- Body: 14px.
- Secondary text: 12–13px.
- Buttons: 13–14px.
- Table content: 13px.

Use consistent line heights and letter spacing.

Avoid unnecessarily large headings.

---

# 5. APPLICATION ARCHITECTURE

Build the following complete application structure.

## Public Pages

1. Landing Page
2. Login Page
3. Signup Page
4. Forgot Password Page
5. Reset Password Page
6. 404 Not Found Page

## Authenticated Dashboard

1. Overview
2. My Links
3. Create Link
4. Link Details
5. Analytics
6. Custom Domains
7. QR Codes
8. Settings
9. Profile
10. Billing / Plans (UI-ready)
11. Help / Documentation

All pages must be connected through proper navigation.

Do not create disconnected screens.

---

# 6. LANDING PAGE

Design a premium SaaS landing page for CRUMS.

## Navigation Bar

Left:
- CRUMS logo.

Center:
- Features.
- How it works.
- Pricing.
- Documentation.

Right:
- Log in.
- Get Started.

Keep the navigation minimal and sticky if appropriate.

## Hero Section

Headline:

"Short links. Clear insights."

Supporting description:

"Create, manage, and track your links with a simple URL shortener built for speed and clarity."

Primary CTA:
"Start shortening"

Secondary CTA:
"Explore dashboard"

Add a clean product dashboard preview below the hero.

Do not use generic stock images or AI illustrations.

## Features Section

Create six feature cards:

1. Fast URL Shortening
2. Custom Short Links
3. Link Analytics
4. QR Code Generation
5. Custom Domains
6. Link Management

Each card should have:
- Monochrome Lucide icon.
- Short heading.
- One-line description.
- Consistent styling.

## How It Works

Show three simple steps:

1. Paste your long URL.
2. Customize your short link.
3. Share and track clicks.

Use a clean horizontal layout on desktop and vertical layout on mobile.

## Analytics Preview

Show a realistic preview containing:
- Total clicks.
- Link performance.
- Click activity chart.
- Recent links.

## Pricing Section

Create three pricing cards:

Free:
- Basic URL shortening.
- Limited monthly clicks.
- Basic analytics.
- Standard links.

Pro:
- Higher link limits.
- Advanced analytics.
- Custom aliases.
- QR codes.
- Custom domains.

Business:
- Higher usage limits.
- Advanced link management.
- Multiple team members.
- Priority support.

Use clearly marked placeholder pricing if actual pricing has not been decided.

Do not invent payment integrations.

## FAQ Section

Include:
- What is CRUMS?
- How do I shorten a URL?
- Can I customize my short links?
- Can I track clicks?
- Do short links expire?
- Can I use my own domain?

## Footer

Include:
- Logo.
- Product links.
- Documentation.
- Privacy Policy.
- Terms of Service.
- Contact.

---

# 7. AUTHENTICATION UI

Create consistent authentication pages.

## Login Page

Include:
- CRUMS logo.
- Welcome heading.
- Email field.
- Password field.
- Show/hide password.
- Remember me.
- Forgot password.
- Login button.
- Signup link.

## Signup Page

Include:
- Full name.
- Email.
- Password.
- Confirm password.
- Terms acceptance.
- Create account button.
- Login link.

## Forgot Password

Include:
- Email field.
- Send reset link button.
- Back to login.

## Reset Password

Include:
- New password.
- Confirm password.
- Password requirements.
- Reset password button.

Design requirements:
- Centered authentication card.
- Minimal borders.
- No unnecessary illustrations.
- Consistent input styling.
- Clear validation messages.
- Loading, success, and error states.

---

# 8. MAIN DASHBOARD LAYOUT

This is the most important section.

Create a professional dashboard shell with a fixed-height top header and a collapsible sidebar.

## Sidebar

Width: approximately 240px.

Collapsed width: approximately 72px.

Top:
- CRUMS logo.
- Workspace selector.

Navigation groups:

MAIN:
- Overview.
- Links.
- Analytics.

MANAGEMENT:
- Custom Domains.
- QR Codes.

PREFERENCES:
- Settings.
- Help & Support.

Bottom:
- User avatar.
- User name.
- User email.
- Profile dropdown.

Sidebar requirements:
- Monochrome Lucide icons.
- Clear active navigation state.
- Subtle hover background.
- Collapsible behavior.
- Tooltips when collapsed.
- Responsive mobile drawer.
- Consistent spacing.

## Header

Include:
- Breadcrumb navigation.
- Current page title where appropriate.
- Search button.
- Keyboard shortcut hint.
- Theme switcher.
- Notification icon.
- User profile menu.

Keep the header clean and compact.

---

# 9. OVERVIEW DASHBOARD

Create a complete overview dashboard.

## Page Header

Title: "Overview"

Description:
"Manage and measure your short links."

Actions:
- Export.
- Create Link.

## Statistics Cards

Create four cards:

1. Total Links
2. Total Clicks
3. Active Links
4. Clicks This Month

Each card should display:
- Main numerical value.
- Comparison with previous period.
- Small neutral trend indicator.
- Appropriate monochrome icon if needed.

Avoid colorful statistic cards.

## Click Activity Chart

Create a large chart section.

Title: "Click Activity"

Include:
- 7 Days.
- 30 Days.
- 90 Days.
- Date labels.
- Click count.
- Tooltip on hover.

Use Recharts.

Keep the chart monochromatic and visually consistent with the theme.

## Recent Links Table

Columns:

- Short Link.
- Destination.
- Clicks.
- Created.
- Status.
- Actions.

Each row should include:
- Short URL.
- Original destination.
- Click count.
- Creation date.
- Active / Expired status.
- Copy button.
- More actions dropdown.

Add:
- View all links.
- Search.
- Pagination where appropriate.

## Quick Create Section

Add a compact URL creation area.

Include:
- Long URL input.
- Shorten button.

After submission, show the generated short link and copy action.

---

# 10. MY LINKS PAGE

Create a complete link management interface.

Page title: "My Links"

Description:
"Create, organize, and manage all your short links."

Top actions:
- Search links.
- Filter.
- Sort.
- Create Link.

## Filters

Implement:
- All Links.
- Active.
- Expired.
- Archived.

Additional filters:
- Creation date.
- Click count.
- Domain.

## Links Table

Columns:

1. Short URL.
2. Original URL.
3. Clicks.
4. Created Date.
5. Expiration.
6. Status.
7. Actions.

Actions:
- Copy URL.
- Open original URL.
- View analytics.
- Edit link.
- Generate QR code.
- Disable link.
- Archive link.
- Delete link.

Add:
- Pagination.
- Empty state.
- Loading skeleton.
- Error state.
- Search no-results state.

On mobile, transform the table into clean link cards instead of forcing horizontal scrolling.

---

# 11. CREATE LINK EXPERIENCE

This interaction must be extremely polished.

Use a dedicated page or a clean modal/drawer.

Title:
"Create a short link"

Description:
"Turn a long URL into a short, shareable link."

## Form Fields

1. Destination URL
   - Required.
   - URL validation.
   - Placeholder: https://example.com/your-long-url

2. Custom Alias
   - Optional.
   - Placeholder: my-custom-link.
   - Show the selected domain as a prefix.

3. Domain
   - Dropdown.
   - Default domain selected.

4. Link Expiration
   - Optional.
   - Date picker.

5. Password Protection
   - Optional UI, only if supported by the backend.

6. Link Description
   - Optional.

Buttons:
- Cancel.
- Create Short Link.

## After Creation

Display a success result containing:
- Generated short URL.
- Copy button.
- Open link button.
- Generate QR code button.
- Create another button.
- View analytics button.

Provide a clean success state.

Avoid unnecessary celebration animations.

---

# 12. LINK DETAILS PAGE

Create a dedicated details page for every individual short link.

Header:
- Short URL.
- Copy button.
- Edit button.
- Status badge.
- More actions.

Display:
- Original destination URL.
- Created date.
- Expiration date.
- Custom alias.
- Total clicks.

Analytics sections:
- Click activity chart.
- Top countries.
- Devices.
- Browsers.
- Operating systems.
- Referrers.

Add a recent clicks table if the backend supports individual click records.

Include:
- Date filters.
- Export option.
- Back to Links navigation.

Clearly distinguish unavailable analytics from zero values.

---

# 13. ANALYTICS PAGE

Create a comprehensive analytics dashboard.

Page title:
"Analytics"

Description:
"Understand how people interact with your short links."

## Top Filters

- Date range selector.
- Link selector.
- Domain selector.
- Export button.

## Main Metrics

- Total Clicks.
- Unique Visitors (only if supported).
- Average Daily Clicks.
- Top Performing Link.

## Analytics Visualizations

Create separate sections for:

1. Clicks Over Time.
2. Clicks by Country.
3. Device Distribution.
4. Browser Distribution.
5. Operating Systems.
6. Referrer Sources.
7. Top Performing Links.

Use:
- Recharts.
- Monochrome line charts.
- Neutral bar charts.
- Simple data tables.

Avoid rainbow-colored pie charts.

For maps, use a restrained monochrome visualization if geographical data is available.

Do not invent analytics values or claim unique visitors if the backend only records clicks.

---

# 14. CUSTOM DOMAINS PAGE

Create a domain management interface.

Title:
"Custom Domains"

Description:
"Connect your own domain to create branded short links."

Include:
- Add Domain button.
- Domain list.
- Verification status.
- DNS status.
- Default domain indicator.
- Created date.
- Actions.

## Add Domain Dialog

Fields:
- Domain name.
- Set as default checkbox.

After adding a domain, show DNS configuration instructions.

Display:
- Required DNS record type.
- Host.
- Value.
- Verification status.

Actions:
- Verify domain.
- Set as default.
- Remove domain.

Clearly show pending, verified, and failed verification states.

Do not pretend a domain is verified without actual backend confirmation.

---

# 15. QR CODES PAGE

Create a QR code management interface.

Features:
- Generate QR code from a short URL.
- Select a link.
- QR code preview.
- Download PNG.
- Download SVG if supported.
- Copy link.
- View associated analytics.

Design:
- Simple white/dark QR preview surface.
- Minimal controls.
- Clean download actions.

Allow users to access QR generation from individual link actions as well.

---

# 16. SETTINGS PAGE

Create a tab-based settings interface.

Tabs:

## General
- Display name.
- Email.
- Workspace name.
- Save changes.

## Appearance
- Light theme.
- Dark theme.
- System theme.

## Security
- Change password.
- Session management UI if supported.

## Notifications
- Email notification preferences.
- Product update preferences.

## Account
- Account information.
- Delete account action.
- Confirmation dialog.

Every setting should have clear save feedback.

---

# 17. PROFILE AND USER MENU

Create a profile dropdown containing:
- User avatar.
- Name.
- Email.
- Profile settings.
- Theme preference.
- Help.
- Logout.

Implement a polished dropdown with keyboard and outside-click behavior.

---

# 18. GLOBAL COMPONENT DESIGN SYSTEM

Create reusable components.

Components should include:

- Button.
- IconButton.
- Input.
- PasswordInput.
- Textarea.
- Select.
- Dropdown.
- Checkbox.
- Switch.
- DatePicker.
- Modal.
- Drawer.
- Tooltip.
- Popover.
- Tabs.
- Badge.
- Card.
- StatCard.
- DataTable.
- Pagination.
- SearchInput.
- Breadcrumb.
- Avatar.
- Toast.
- Alert.
- EmptyState.
- LoadingSkeleton.
- ConfirmDialog.
- ChartContainer.

All components must support both themes.

## Buttons

Primary:
- Solid monochrome background.
- High contrast.
- Subtle hover transition.

Secondary:
- Transparent or surface background.
- Thin border.

Danger:
- Restrained red for destructive actions only.

## Inputs

- Height: approximately 40px.
- Thin border.
- Consistent radius.
- Clear focus ring.
- Proper disabled state.
- Error state.
- Placeholder color.

## Cards

- Thin border.
- Minimal padding.
- No unnecessary shadow.
- Consistent corner radius.

## Tables

- Compact row height.
- Clear column alignment.
- Subtle dividers.
- Consistent typography.
- Proper hover state.
- Responsive behavior.

---

# 19. THEME SYSTEM

Implement a complete theme switcher.

Available themes:
- Light.
- Dark.
- System.

Requirements:

1. Theme switcher available in the header.
2. Theme preference also available in settings.
3. Persist the selected theme using localStorage.
4. Detect system preference when System is selected.
5. Avoid theme flashing on page load.
6. Apply themes consistently to all components.
7. Charts must adapt to the active theme.
8. Modals, dropdowns, tooltips, tables, and inputs must also adapt.

Never create two separate layouts for light and dark modes.

Only colors should change.

---

# 20. RESPONSIVE DESIGN

The entire application must work perfectly on:

- Desktop.
- Laptop.
- Tablet.
- Mobile.

## Desktop

- Full sidebar.
- Spacious dashboard.
- Proper content width.
- Tables with all columns.

## Tablet

- Collapsible sidebar.
- Reduced grid columns.
- Responsive cards.
- Compact header.

## Mobile

- Sidebar becomes a drawer.
- Header becomes compact.
- Stats become a two-column grid or single column on narrow screens.
- Charts remain readable.
- Tables become cards where appropriate.
- Buttons remain accessible.
- Forms use full width.
- Modals become mobile-friendly sheets or full-screen dialogs.

No horizontal overflow.

No broken layouts.

---

# 21. INTERACTION AND ANIMATION

Use restrained interactions.

Allowed:
- Smooth sidebar transitions.
- Subtle button hover.
- Dropdown fade/scale.
- Modal transitions.
- Toast notifications.
- Skeleton loading.
- Chart tooltip interactions.

Avoid:
- Bouncing animations.
- Floating cards.
- Glowing buttons.
- Animated gradients.
- Parallax effects.
- Excessive motion.

Use approximately 150–200ms transitions.

Respect reduced-motion accessibility settings.

---

# 22. EMPTY, LOADING, AND ERROR STATES

Do not design only the successful state.

Every important page must include appropriate states.

## Empty States

Examples:

Links:
"You haven't created any links yet."

Analytics:
"No analytics data available for this period."

Domains:
"No custom domains connected."

QR Codes:
"No QR codes generated yet."

Each empty state should include a useful action.

## Loading States

Implement:
- Dashboard skeletons.
- Table skeletons.
- Chart loading placeholders.
- Button loading states.
- Page-level loading states.

## Error States

Implement:
- Network error.
- Invalid input.
- Failed link creation.
- Failed domain verification.
- Unauthorized session.
- Missing resource.

Provide clear recovery actions.

---

# 23. ACCESSIBILITY

Follow accessible design practices.

- Semantic HTML.
- Proper labels.
- Keyboard navigation.
- Visible focus indicators.
- Accessible modal behavior.
- Accessible dropdowns.
- Sufficient color contrast.
- Screen-reader-friendly icon buttons.
- Meaningful alt text.
- Proper form error associations.

Do not rely only on color to communicate status.

---

# 24. TECHNICAL IMPLEMENTATION

First inspect the existing project structure and identify its current framework, dependencies, routing, authentication flow, API structure, and styling conventions.

Preserve working existing functionality.

Do not unnecessarily replace the project's architecture.

If starting from scratch, use:

- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- shadcn/ui.
- Lucide React.
- React Router.
- Recharts.
- React Hook Form.
- Zod.

Recommended organization:

src/
  components/
    ui/
    layout/
    dashboard/
    links/
    analytics/
    forms/
  pages/
    public/
    auth/
    dashboard/
  hooks/
  context/
  services/
  utils/
  types/
  styles/

Create reusable components instead of duplicating UI.

Use clean TypeScript types.

Use proper routing.

Keep business logic separate from presentation.

Avoid unnecessary dependencies.

Do not put the entire application in one component.

---

# 25. BACKEND INTEGRATION REQUIREMENTS

This is a frontend task, but the UI must be ready for real backend integration.

Before implementing API-dependent functionality:

1. Inspect available backend endpoints.
2. Understand existing authentication.
3. Inspect existing data models.
4. Reuse existing API services.
5. Match the backend response structures.
6. Do not invent working API endpoints.

Create organized API service modules for:

- Authentication.
- Links.
- Analytics.
- Domains.
- QR codes.
- User profile.
- Settings.

Handle:
- Loading.
- Success.
- Error.
- Unauthorized responses.
- Empty responses.

If an endpoint does not exist, create a clearly isolated mock-data service for UI development.

Never pretend mock data is real backend data.

Use realistic sample data only for development previews.

Do not break existing authentication or backend functionality.

---

# 26. LINK MANAGEMENT UX DETAILS

Pay special attention to small interactions.

For every short link:

- Copy should work.
- Copy confirmation should appear.
- Clicking a short link should open it in a new tab where appropriate.
- Long destination URLs should truncate gracefully.
- Full destination should be available through a tooltip or details view.
- Expired links must be visually distinguishable.
- Disabled links must have a clear state.
- Delete actions require confirmation.
- Edit actions must populate existing values.
- Search should work.
- Filters should work.
- Sorting should work.
- Pagination should work.

Do not leave buttons that look functional but do nothing.

---

# 27. DASHBOARD DATA PRESENTATION

Use a consistent data hierarchy.

Example statistics:

Total Links: 128

Total Clicks: 24,891

Active Links: 96

Clicks This Month: 8,420

Example links:

cut.cr/product

cut.cr/launch

cut.cr/docs

cut.cr/github

Use realistic example destinations.

These values are placeholders for visual development only.

Ensure all sample data is clearly separated from real application data.

---

# 28. PERFORMANCE AND CODE QUALITY

Requirements:

- Avoid unnecessary re-renders.
- Lazy-load appropriate routes.
- Use reusable components.
- Avoid oversized components.
- Keep bundle size reasonable.
- Use responsive images where applicable.
- Avoid layout shifts.
- Optimize chart rendering.
- Avoid unnecessary animation libraries.
- Keep CSS maintainable.
- Remove unused code.
- Ensure there are no console errors.

---

# 29. FINAL QUALITY CHECKLIST

Before considering the project complete, verify every item.

## Branding
- [ ] CRUMS name everywhere.
- [ ] Consistent logo.
- [ ] Consistent Inter typography.
- [ ] Consistent monochrome visual language.

## Design
- [ ] Vercel-inspired UI.
- [ ] No gradients.
- [ ] No AI color schemes.
- [ ] No inconsistent fonts.
- [ ] No unnecessary shadows.
- [ ] Consistent spacing.
- [ ] Consistent border radius.

## Pages
- [ ] Landing page.
- [ ] Login.
- [ ] Signup.
- [ ] Forgot password.
- [ ] Reset password.
- [ ] Overview.
- [ ] Links.
- [ ] Link creation.
- [ ] Link details.
- [ ] Analytics.
- [ ] Custom domains.
- [ ] QR codes.
- [ ] Settings.
- [ ] Profile.
- [ ] Billing UI.
- [ ] Help page.
- [ ] 404 page.

## Functionality
- [ ] Navigation works.
- [ ] Theme switching works.
- [ ] Theme preference persists.
- [ ] Forms validate.
- [ ] Search works.
- [ ] Filters work.
- [ ] Sorting works.
- [ ] Pagination works.
- [ ] Copy actions work.
- [ ] Dialogs work.
- [ ] Dropdowns work.
- [ ] Responsive sidebar works.
- [ ] Notifications work.
- [ ] Loading states work.
- [ ] Error states work.
- [ ] Empty states work.

## Responsive
- [ ] Desktop.
- [ ] Tablet.
- [ ] Mobile.
- [ ] No horizontal overflow.
- [ ] No broken components.

## Code Quality
- [ ] No TypeScript errors.
- [ ] No console errors.
- [ ] No broken imports.
- [ ] No dead buttons.
- [ ] No duplicated design logic.
- [ ] Existing backend integration preserved.

---

# 30. FINAL EXECUTION INSTRUCTIONS

Follow this implementation sequence:

PHASE 1 — Inspect the existing project and understand its architecture.

PHASE 2 — Establish the CRUMS brand identity, typography, colors, CSS variables, and reusable design system.

PHASE 3 — Build the main application shell, responsive sidebar, header, navigation, and theme switching.

PHASE 4 — Build the overview dashboard.

PHASE 5 — Build link management, link creation, and link details.

PHASE 6 — Build analytics, custom domains, and QR code pages.

PHASE 7 — Build settings, profile, authentication, landing page, and supporting pages.

PHASE 8 — Connect all existing backend functionality and create isolated mock services for unavailable endpoints.

PHASE 9 — Implement responsive behavior, loading states, error states, empty states, and accessibility.

PHASE 10 — Test every route, interaction, theme, and responsive breakpoint.

IMPORTANT FINAL RULES:

1. Do not stop after creating the dashboard.
2. Do not deliver only a visual prototype.
3. Do not leave important pages unfinished.
4. Do not use generic template styling.
5. Do not change the CRUMS branding.
6. Do not introduce gradients or random colors.
7. Do not remove existing project functionality.
8. Do not create fake backend integrations.
9. Do not leave nonfunctional buttons.
10. Do not sacrifice consistency for decorative design.

Build the complete CRUMS frontend as one cohesive SaaS product.

**FINAL DESIGN TARGET:**

A premium, minimal, Vercel-inspired URL-shortening platform with a sophisticated monochrome identity, consistent light and dark themes, excellent information hierarchy, polished interactions, and a complete responsive user experience.

The application should look and feel like a real product ready to be presented to customers.

Prioritize quality, consistency, and completeness over rushing through implementation.