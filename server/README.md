# Dispatch API (optional backend)

Express + MongoDB + JWT. Roles: `user`, `business`, `admin`. No OTP — register and log in with email + password.

## Setup
```bash
cd server
npm install
cp .env.example .env     # set MONGO_URI and the two JWT secrets
npm run seed             # sample data
npm run dev              # http://localhost:5000/api/health
```
Seed logins: `admin@dispatch.io / admin123`, `provider@demo.com / demo123`, `customer@demo.com / demo123`.

## Routes
| Base | Purpose |
|---|---|
| `POST /api/auth/register`, `/login`, `/refresh`, `GET /me` | Auth (providers also send `businessName`, `category`, `city`) |
| `/api/users/me` | Update own profile |
| `/api/businesses` | Public list, own business (`/me`) |
| `/api/services` | Public search, own services CRUD |
| `/api/bookings` | Create, list mine, status changes (pending → confirmed → done / cancelled) |
| `/api/reviews` | Leave review, provider reply, list |
| `/api/categories` | Public list |
| `/api/chat` + Socket.io | Conversations |
| `/api/admin` | Users, businesses (approve/suspend), bookings, reports, categories |

Role checks are enforced on the server for every protected route. Send `Authorization: Bearer <accessToken>`.
