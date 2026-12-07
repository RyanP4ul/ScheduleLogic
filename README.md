# ScheduLogic

## Installation

### 1. Clone repository

git clone https://github.com/LynxDCat/Schedulogic.git

### 2. Backend

cd backend
npm install

### 3. Environment

Copy .env.example to the newly created .env


Configure DATABASE_URL and JWT_SECRET


For DATABASE_URL use DATABASE_URL="postgresql://postgres:THEIR_PASSWORD@localhost:5432/THEIR_DATABASE_NAME"

<img width="597" height="38" alt="image" src="https://github.com/user-attachments/assets/808814a9-4cb6-4fe5-baef-521c98a47ada" />


### 4. Database

Create a PostgreSQL database named schedulogic in pgAdmin application.

Open a new terminal and run:

- npx prisma migrate deploy

- npx prisma generate
  
- npx prisma db seed

Run these commands from `backend`. The seed reads the JSON exports in the repository's
`database` folder and imports their relationships in one transaction. Rerunning the
seed reuses matching records and preserves existing passwords. Backend startup runs
only the admin bootstrap.

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` to choose the bootstrap
login. Set `ADMIN_EMAIL=admin@schedulogic.com` to use the administrator in the export.
The export omits passwords. For other imported accounts, use User Management to
set a temporary password before their first login. Archived ZIP downloads require
the matching files in `backend/storage/archives` when seeding a new database.

### 5. Start backend

npm run dev

### 6. Frontend

Open another terminal and run:

- cd frontend

- npm install

- npm run dev

Open in http://localhost:5173
