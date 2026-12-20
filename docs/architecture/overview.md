# Project layout

| Directory | Responsibility |
| --- | --- |
| [frontend](frontend.md) | React pages, shared components, CSS, assets, hooks and tests |
| [backend](backend.md) | FastAPI entry point, service modules and tests |
| [supabase](database.md) | Database audit, migrations and policy tests |
| docs | Setup, API notes, deployment and historical weather documentation |

React Router retains direct links. Page components compose feature components. Hooks own user interactions and call service modules. Supabase Auth provides the current user through AuthContext. On protected pages, ProtectedRoute waits for session restoration.

The login and profile flows talk to Supabase directly. Dashboard weather and voice go through FastAPI. Business, loan and scheme forms share the business chat page.
