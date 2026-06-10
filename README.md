# LMS API — Node.js + Express + PostgreSQL

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Create PostgreSQL database
```bash
psql -U postgres -c "CREATE DATABASE lms_db;"
```

### 3. Configure environment
Edit `.env` with your PostgreSQL credentials:
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=lms_db
DB_USER=postgres
DB_PASSWORD=yourpassword
JWT_SECRET=any_long_random_string
```

### 4. Run migrations (creates tables)
```bash
npm run migrate
```

### 5. Seed with demo data
```bash
npm run seed
```

### 6. Start the server
```bash
npm run dev       # development (auto-restarts on save)
npm start         # production
```

Server runs on **http://localhost:5000**

---

## Demo accounts (password: `demo1234`)

| Role    | Email                        | Plan   |
|---------|------------------------------|--------|
| Admin   | admin@edusync.com            | —      |
| Learner | priya.sharma@example.com     | Silver |
| Learner | arjun.mehta@example.com      | Gold   |
| Learner | sneha.patil@example.com      | Bronze |

---

## API Endpoints

### Auth
| Method | Endpoint                | Description              |
|--------|-------------------------|--------------------------|
| POST   | /api/auth/login         | Login → returns JWT      |
| GET    | /api/auth/me            | Get current user (auth)  |
| POST   | /api/auth/set-password  | Learner first-time setup |

### Learners (admin only)
| Method | Endpoint             | Description         |
|--------|----------------------|---------------------|
| GET    | /api/learners        | List all learners   |
| GET    | /api/learners/:id    | Get learner         |
| POST   | /api/learners        | Create learner      |
| PUT    | /api/learners/:id    | Update learner      |
| DELETE | /api/learners/:id    | Delete learner      |

### Courses
| Method | Endpoint                      | Description              |
|--------|-------------------------------|--------------------------|
| GET    | /api/courses                  | List courses             |
| GET    | /api/courses/:id              | Course + its resources   |
| POST   | /api/courses                  | Create course (admin)    |
| PUT    | /api/courses/:id              | Update course (admin)    |
| DELETE | /api/courses/:id              | Delete course (admin)    |
| POST   | /api/courses/:id/enroll       | Enroll learner           |
| GET    | /api/courses/:id/enrollments  | Enrollments (admin)      |

### Resources
| Method | Endpoint             | Description                              |
|--------|----------------------|------------------------------------------|
| GET    | /api/resources       | Admin: all · Learner: only assigned      |
| GET    | /api/resources/:id   | Get resource                             |
| POST   | /api/resources       | Upload resource (admin, multipart/form)  |
| PUT    | /api/resources/:id   | Update resource (admin)                  |
| DELETE | /api/resources/:id   | Delete resource (admin)                  |

### Assignments
| Method | Endpoint                     | Description                       |
|--------|------------------------------|-----------------------------------|
| GET    | /api/assignments             | Admin: all · Learner: own         |
| POST   | /api/assignments             | Assign resources to learners      |
| POST   | /api/assignments/by-course   | Assign all course resources       |
| DELETE | /api/assignments/:id         | Remove assignment                 |

### Reports (admin only)
| Method | Endpoint                       | Description              |
|--------|--------------------------------|--------------------------|
| GET    | /api/reports                   | Dashboard stats          |
| GET    | /api/reports/learner-progress  | Per-learner completions  |

---

## Authentication

All routes (except `/api/auth/login`) require a Bearer token:
```
Authorization: Bearer <token>
```

Token is returned from POST /api/auth/login.

---

## Connecting to Next.js frontend

Once the backend is running, update `lms-ui` to call these APIs instead of reading from `lib/mockData.js`.
