# Attendance Management System

## About
An internal employee attendance management system developed to manage employee accounts, attendance records, and check-in/check-out activities.

## Features
- Employee registration and login
- Role-based access (Admin and Employee)
- Employee dashboard
- Check-in and check-out
- Attendance records
- Employee profiles

## Technologies Used

**Frontend**
- React.js
- CSS

**Backend**
- Node.js
- Express.js
- PostgreSQL
- Prisma ORM

## Project Structure
```text
attendance-tool/
├── frontend/
├── backend/
├── .gitignore
└── README.md
```

## Installation

1. Clone the repository:
   `git clone YOUR_REPOSITORY_URL`

2. Install frontend dependencies:
   `cd frontend`
   `npm install`

3. Install backend dependencies:
   `cd backend`
   `npm install`

## Environment Variables

Create a `.env` file in the backend folder and configure the required environment variables.

Example:
```env
DATABASE_URL=
JWT_SECRET=
```

## Running the Project

Start the backend:
```bash
cd backend
npm run dev
```

Start the frontend in another terminal:
```bash
cd frontend
npm run dev
```

## Author
Developed as an internal employee management tool for Rasthi.