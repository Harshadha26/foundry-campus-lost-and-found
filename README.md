# FOUNDRY — Campus Lost & Found Platform

> **"Lost Something? Let's Help You Find It."**

Foundry is a full-stack, college-focused lost-and-found web application. Students who **lose** an item can register, log in, and publish a lost-item report with a photograph, location, date lost, and optional reward. Anyone visiting the site can browse active lost items and contact the owner **directly by email** — there is intentionally **no found-item upload form or found-item listing feed**.

---

## Features

- **Public Landing Page**: Brand hero, live DB stats, "How Foundry Works" walkthrough, recently reported lost items, and working footer links.
- **Student Registration**: Validates Full Name, Email ID (any valid domain such as `.com`, `.org`, `.edu`), unique Student ID, Password strength, and Confirm Password. Passwords are hashed with **bcrypt** (12 rounds). Redirects to Login after registration.
- **Strict 3-Field Login**: Verifies **Name + Student ID + Password** together against the registered account. Issues signed **JWT** stored in an `httpOnly` cookie (and supports `Authorization: Bearer` tokens for API clients).
- **Active Lost Items Dashboard**: Displays only active lost items with photo, name, description, category, lost location, date lost, owner name, **owner email**, optional reward badge, and status badge. Includes debounced search, category dropdown & quick pills, dynamic location filter, sorting, loading skeletons, and empty states.
- **Report Lost Item**: Authenticated students upload a JPG/JPEG/PNG/WEBP image (validated by MIME type, size, **and file magic bytes**), preview it before submit, add details, and toggle **No Reward** or enter an optional reward amount.
- **Item Detail Page**: Large image, complete description, metadata, optional reward note, owner contact box with copy-email button, and a **CONTACT OWNER** `mailto:` button with a prefilled subject and body.
- **My Reports & Profile**: View Active / Recovered / All reports, edit your own reports, delete with confirmation modal, toggle status between **Active** and **Recovered** (recovered items are removed from the public active dashboard), edit profile Name/Email, and log out.
- **Security**: `helmet`, restricted CORS, rate limiting on auth & API routes, Zod input validation, parameterized SQL queries, magic-byte upload verification, strict ownership checks on edit/delete/status endpoints, and safe error handling that never leaks secrets or internal IDs.

---

## Folder Structure

```text
foundry/
├── frontend/                  # React 18 + Vite + Tailwind CSS + Lucide Icons
│   ├── src/
│   │   ├── components/        # Navbar, Footer, ItemCard, ItemForm, badges, modals
│   │   ├── context/           # AuthContext, ToastContext
│   │   ├── layouts/           # MainLayout
│   │   ├── pages/             # Landing, Dashboard, Detail, Login, Register, Report, Edit, MyReports
│   │   ├── services/          # Axios API client (api.js)
│   │   ├── utils/             # Constants, formatters, mailto builder
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── vite.config.js
│   └── package.json
│
├── backend/                   # Node.js + Express REST API
│   ├── config/                # env.js, db.js (PostgreSQL pool), supabase.js
│   ├── controllers/           # authController, itemController, userController
│   ├── middleware/            # auth.js, upload.js, rateLimit.js, errorHandler.js
│   ├── models/                # userModel.js, itemModel.js (parameterized SQL)
│   ├── routes/                # authRoutes, itemRoutes, userRoutes
│   ├── scripts/               # initDb.js (applies database/schema.sql)
│   ├── tests/                 # Automated workflow & security tests
│   ├── utils/                 # constants, validators, storage, token
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
│
├── database/
│   └── schema.sql             # PostgreSQL / Supabase schema with indexes & triggers
│
└── README.md
```

---

## Prerequisites

- **Node.js** v18+ (LTS recommended) and **npm**
- A **Supabase** project (free tier works great) **or** any local **PostgreSQL 14+** database

---

## 1. Supabase Setup (Database & Image Storage)

1. Go to [https://supabase.com](https://supabase.com) and create a new project.
2. **Apply the database schema**:
   - Open **SQL Editor** in your Supabase Dashboard.
   - Copy and paste the contents of [`database/schema.sql`](./database/schema.sql) and click **Run**.
   - *(Alternatively, after setting `DATABASE_URL` in `backend/.env`, run `npm run db:init` from `foundry/backend`.)*
3. **Get your PostgreSQL connection string**:
   - Go to **Project Settings → Database → Connection String → URI**.
   - Copy the URI (Session Pooler or Direct URI) and replace `[YOUR-PASSWORD]` with your database password.
4. **Create the Storage Bucket for item images**:
   - Go to **Storage → New bucket**.
   - Name it **`lost-items`**.
   - Toggle **Public bucket** **ON** so uploaded images can be displayed on the homepage.
   - Go to **Project Settings → API** and copy:
     - **Project URL** (`SUPABASE_URL`)
     - **`service_role` key** (`SUPABASE_SERVICE_ROLE_KEY`) — *keep this secret on the backend only!*

> **Local fallback note:** If you omit `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` during initial local testing, the backend automatically saves validated images to `backend/uploads/` and serves them at `/uploads/...`. Once you add your Supabase Storage credentials, new uploads go directly to Supabase Storage.

---

## 2. Environment Configuration

### Backend (`foundry/backend/.env`)

Copy the example file and fill in your credentials:

```bash
cd foundry/backend
cp .env.example .env
```

On Windows PowerShell:

```powershell
cd foundry\backend
Copy-Item .env.example .env
```

Generate a strong `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Fill in `foundry/backend/.env`:

```env
PORT=5001
NODE_ENV=development
CLIENT_URL=http://localhost:5173

DATABASE_URL=postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres
DATABASE_SSL=true

JWT_SECRET=<paste-generated-secret>
JWT_EXPIRES_IN=7d

SUPABASE_URL=https://<your-project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
SUPABASE_STORAGE_BUCKET=lost-items

MAX_IMAGE_SIZE_MB=5
DEFAULT_CURRENCY=₹
```

### Frontend (`foundry/frontend/.env`) *(Optional)*

```powershell
cd foundry\frontend
Copy-Item .env.example .env
```

`VITE_API_BASE_URL` can remain empty in local development because Vite proxies `/api` and `/uploads` directly to `http://localhost:5001`.

---

## 3. Install Dependencies

Open two terminals (or run sequentially):

```bash
# Terminal 1: Backend dependencies
cd foundry/backend
npm install

# Terminal 2: Frontend dependencies
cd foundry/frontend
npm install
```

> **Windows PowerShell tip:** If PowerShell blocks `npm` scripts due to ExecutionPolicy, use `npm.cmd install` and `npm.cmd run dev` instead.

---

## 4. Run the Application Locally

Start the **backend** first:

```bash
cd foundry/backend
npm run dev
```

In a second terminal, start the **frontend**:

```bash
cd foundry/frontend
npm run dev
```

### Localhost URLs

| Service | URL |
|---|---|
| **Frontend (Web App)** | http://localhost:5173 |
| **Backend REST API** | http://localhost:5001/api |
| **API Health Check** | http://localhost:5001/api/health |

---

## 5. REST API Reference

### Authentication (`/api/auth`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a student (`fullName`, `email`, `studentId`, `password`, `confirmPassword`) |
| `POST` | `/api/auth/login` | Public | Login with **exact 3 fields**: `name`, `studentId`, `password` |
| `GET` | `/api/auth/me` | Required | Get current authenticated student |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie |

### Lost Items (`/api/items`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/items` | Public | List lost items (`search`, `category`, `location`, `sort`, `status`, `limit`) |
| `GET` | `/api/items/locations` | Public | Get distinct active lost locations for filter dropdown |
| `GET` | `/api/items/mine` | Required | List authenticated student's Active & Recovered reports + stats |
| `GET` | `/api/items/:id` | Public | Get detailed lost-item report (includes owner email; no private fields) |
| `POST` | `/api/items` | Required | Create a lost-item report (`multipart/form-data` with `image`) |
| `PUT` | `/api/items/:id` | Owner | Update own report (JSON or `multipart/form-data`) |
| `PATCH` | `/api/items/:id/status` | Owner | Update status (`Active` or `Recovered`) |
| `DELETE` | `/api/items/:id` | Owner | Delete own report and clean up uploaded image |

### Profile (`/api/users`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/users/me` | Required | Get student profile and report counts |
| `PUT` | `/api/users/me` | Required | Update `name` and/or `email` |

---

## 6. Running Automated Tests

From `foundry/backend`:

```bash
npm test
```

The test suite verifies registration, duplicate prevention, 3-field login, invalid login rejection, lost-item reporting with image validation, reward vs. no-reward handling, search/filter/sort, owner email visibility, edit/delete/recovered status, cross-user edit/delete blocking (`403`), and logout/protected route enforcement (`401`).

---

## 7. Production Build

```bash
cd foundry/frontend
npm run build
```

Deploy `frontend/dist` to Vercel/Netlify (setting `VITE_API_BASE_URL` to your backend URL) and `backend/` to Render/Railway/Fly.io (setting `CLIENT_URL` to your frontend domain and `NODE_ENV=production`).
