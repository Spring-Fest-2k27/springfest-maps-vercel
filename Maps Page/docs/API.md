# Maps API

All endpoints are under `/api` and return JSON. Public list endpoints accept `page` and `limit` (maximum 100). Invalid query parameters return `400`. When `DATABASE_URL` is absent, database-backed routes return `503` with `code: DATABASE_NOT_CONFIGURED`.

## Public endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/venues` | Paginated active venues; optional `q` search |
| GET | `/api/venues/:id` | Venue details and GeoJSON geometry |
| GET | `/api/venues/:id/events` | Published events at a venue |
| GET | `/api/events` | Paginated events; supports `category`, `venueId`, `q`, `from`, `to` |
| GET | `/api/events/:id` | One published event with server-derived status |
| GET | `/api/events/live` | Currently live published events |
| GET | `/api/events/upcoming` | Upcoming published events |
| GET | `/api/events/search?q=...` | Search published events, venues and descriptions |
| GET | `/api/categories` | Active configurable event categories |
| GET | `/api/map/features` | Verified venue/building features as a GeoJSON FeatureCollection |
| GET | `/api/map/venues` | Verified/active venue marker data |
| GET | `/api/map/bounds` | Bounding geometry of available venue footprints |
| GET | `/api/timeline` | Timeline feed in `Asia/Kolkata` |
| GET | `/api/timeline/events` | Alias of the timeline feed |
| POST | `/api/navigation` | Approximate walking route over bundled OpenStreetMap roads and paths for the bundled festival venues; no database required |
| GET | `/api/events/stream` | SSE event-update stream; clients also poll as a fallback |
| GET | `/api/health` | Database/application health status |

## Personal schedule

Authentication is not present in the repository. These endpoints therefore require a future authenticated adapter to provide `x-user-id`; the header is only a temporary development boundary and must be replaced before production.

- `GET /api/users/me/saved-events`
- `POST /api/users/me/saved-events` with `{ "eventId": "uuid" }`
- `DELETE /api/users/me/saved-events/:eventId`

Requests use parameterized PostgreSQL queries. Public routes do not expose administrative mutations.

## Administrator endpoints

Administrator login uses `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_SESSION_SECRET` from the server environment. The browser receives an HTTP-only session cookie.

- `POST /api/admin/login` with `{ "actor": "...", "password": "..." }`
- `POST /api/admin/logout`
- `GET /api/admin/events`
- `POST /api/admin/events`
- `PATCH /api/admin/events/:id`
- `DELETE /api/admin/events/:id` archives an event rather than deleting history
- `GET /api/admin/venues` lists existing venues, parent building matches, four-corner areas, and their separate review statuses
- `POST /api/admin/venues` creates a new venue with four marked corners
- `PATCH /api/admin/venues/:id` updates an existing venue's four-corner area and resets its area review to pending
- `POST /api/admin/venues/:id/review` with `{ "scope": "parent" | "area", "decision": "accepted" | "rejected" }`; accepting a parent building does not verify the exact room area

Every write checks the admin session and records the actor, action, old value, new value, and timestamp in `admin_audit_log`. Poster fields currently accept validated URLs; binary upload storage is not configured.
