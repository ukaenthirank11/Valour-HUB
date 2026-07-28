# Valour HUB

![Valour HUB Logo](assets/logo/valour-logo.webp)

Valour HUB is a modern agency workspace for managing daily operations across admin, manager, and employee roles. It is designed to feel clean, branded, and practical on laptop, mobile, and tablet screens.

The project focuses on giving teams one place for work rather than spreading activity across multiple tools.

## What Valour HUB does

Valour HUB brings together the core parts of an agency workflow:

- secure sign-in and role-based access
- home dashboard
- client management
- task management
- attendance tracking
- content planning
- finance tracking
- profile management
- notifications and activity updates
- responsive navigation for mobile and desktop

## App flow

The app follows a simple working flow:

```mermaid
flowchart TD
  A[Open Valour HUB] --> B[Sign in]
  B --> C{User role}
  C -->|Admin| D[Admin workspace]
  C -->|Manager| E[Manager workspace]
  C -->|Employee| F[Employee workspace]
  D --> G[Manage clients, tasks, reports, finance]
  E --> H[Review tasks, clients, attendance]
  F --> I[Work tasks, attendance, profile]
  G --> J[Save updates to backend]
  H --> J
  I --> J
  J --> K[Show notifications and refresh data]
```

## Visual preview

### Mobile preview

![Valour HUB Mobile Preview](outputs/valour-office/mobile-preview.png)

### Brand assets

- `assets/logo/Valour logo.jpeg`
- `assets/logo/valour-icon.png`
- `assets/logo/valour-logo.webp`

## How the app works

1. The user opens the app.
2. The sign-in screen appears.
3. The app checks the entered credentials.
4. The correct workspace opens based on the user role.
5. The navigation changes depending on the role.
6. The user can view and update records in their permitted modules.
7. Changes are stored in the backend and can be used to trigger notifications.

## Role overview

### Admin

Admin access is intended for workspace control and full management.

Typical admin areas:

- Home
- Clients
- Tasks
- Calendar
- Profile
- Settings
- Reports
- Notifications

### Manager

Manager access is intended for supervision and daily coordination.

Typical manager areas:

- Home
- Clients
- Tasks
- Calendar
- Profile
- Notifications

### Employee

Employee access is streamlined for daily work.

Typical employee areas:

- Home
- Tasks
- Attendance
- Profile
- Settings

## Key features

- clean branded interface
- mobile-first responsive layout
- role-based navigation
- compact screen-friendly text
- table-style pages for content and finance
- profile picture support
- notification-ready structure
- backend-connected data flow

## Screens included in the app

- login
- dashboard
- attendance
- tasks
- reports
- profile
- content
- finance
- approvals
- updates and submission screens

## Data handled by the app

Valour HUB is designed to work with live data rather than fixed sample content. The app can handle:

- task updates
- attendance entries
- content schedules
- finance records
- profile changes
- notification events
- role-based workspace activity

## Mobile and desktop design

The interface is built to stay readable and usable on smaller screens:

- short labels where possible
- tidy spacing
- menu-based mobile navigation
- touch-friendly buttons
- scrollable table sections
- reduced visual clutter
- clear back navigation

## Screenshots and project visuals

This repository currently includes the following project visuals:

- `outputs/valour-office/mobile-preview.png`

If you add more screenshots later, this section is a good place to include:

- login screen
- dashboard screen
- tasks screen
- attendance screen
- content table view
- finance table view
- profile screen

## Hosting notes

Valour HUB is built to work well as a hosted web app.

Recommended setup:

- host the frontend on Vercel
- keep Supabase as the separate backend for auth, realtime, and storage
- keep `config.js` for the public backend connection values
- deploy the root folder directly as a static site
- keep the service worker enabled for offline support, but clear cache after updates

For the best result:

- publish the latest JavaScript and CSS files
- confirm the backend connection is active
- clear browser cache after updates
- test on both mobile and desktop after publishing

## Project structure

- `index.html` — main app entry
- `app-hub.js` — application logic
- `styles-hub.css` — primary styling
- `manifest.webmanifest` — PWA metadata
- `service-worker.js` — offline support and caching
- `assets/` — logos, icons, and media
- `outputs/` — screenshots and exported files

## Recommended verification flow

1. Open the app in a browser.
2. Confirm the logo and layout load correctly.
3. Test sign-in.
4. Check the correct role workspace appears.
5. Verify the navigation on mobile and desktop.
6. Confirm data updates are saved properly.
7. Confirm notifications display as expected.

## Notes for contributors

- keep the visual style minimal and professional
- avoid hard-coded sample data in the UI
- preserve the Valour branding
- keep all new screens responsive
- use short labels for mobile readability
- prefer structured backend data over static content

## Troubleshooting

If the app opens to a blank screen:

- check the browser console for JavaScript errors
- confirm the latest files are deployed
- verify the logo and asset paths exist
- clear cached service worker data
- confirm the backend connection is available

If login does not work:

- confirm the app is reading the correct backend data
- make sure the latest script version is deployed
- clear old browser cache
- verify the user record exists in the live data source

## Status

Valour HUB is an active project being refined for:

- smoother role-based access
- better mobile layout
- cleaner data handling
- notification support
- a polished branded team workspace
