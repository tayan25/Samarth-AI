# React feature map

All JSX entries are relative to `frontend/src/features/`. React Router renders each screen from one `index.html`. Old bookmarks with and without the `/frontend/` prefix are mapped to the routes below by `src/config/paths.js`, keeping their query strings and fragments.

| Browser path | JSX entry |
| --- | --- |
| / | home/pages/LandingPage.jsx |
| /dashboard | home/pages/HomePage.jsx |
| /weather-test | weather/pages/WeatherTestPage.jsx |
| /login | auth/pages/LoginPage.jsx |
| /profile-setup | profile/pages/ProfileSetupPage.jsx |
| /profile | profile/pages/ProfilePage.jsx |
| /start-business | business/pages/StartBusinessPage.jsx |
| /business-chat | business/pages/BusinessChatPage.jsx |
| /revenue | business/pages/RevenuePage.jsx |
| /loan-support | loans/pages/LoanSupportPage.jsx |
| /government-schemes | schemes/pages/GovernmentSchemesPage.jsx |
| /partnerships | partnerships/pages/PartnershipsPage.jsx |
| /premium | premium/pages/PremiumPage.jsx |
| /call-support | support/pages/CallSupportPage.jsx |

## Adding a page

1. Add a page to the owning feature. Put its components, hooks and service calls next to it. Shared UI belongs under `src/components/`.
2. Use MainLayout to load the correct page styles. The global stylesheet is split into variables, resets and remaining rules in the original order. Route-specific CSS is mounted in the document head and removed on exit. The landing page and dashboard request the original Google Fonts.
3. Register a clean path in `src/routes/AppRoutes.jsx`. Use ProtectedRoute when a session is required. Only add a compatibility alias in `src/config/paths.js` if an old bookmark needs one.
4. Use React Router links for page navigation. Keep anchor links for in-page sections. Run the checks in the root README.
