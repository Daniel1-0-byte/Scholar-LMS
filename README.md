# Scholar LMS - Education Management System

A comprehensive Learning Management System (LMS) built with React and Vite, designed to manage schools, teachers, students, grades, attendance, and faculty collaboration.

## Features

- **Super Admin Dashboard**: Manage schools, teachers, and system administration
- **School Management Portal**: Register teachers and manage school operations
- **Teacher Gradebook**: Record grades, attendance, and student feedback
- **Faculty Collaboration Space**: Share course materials and discuss via threaded messaging
- **Absentee Reporting**: Track and report student absences
- **Authentication**: Secure login with email/password and Google OAuth for admins
- **Email Verification**: Account registration with email verification

## Tech Stack

- **Frontend**: React 19 with TypeScript
- **Bundler**: Vite
- **Styling**: Tailwind CSS 4
- **Authentication**: bcryptjs for password hashing, Google OAuth 2.0
- **Icons**: Lucide React
- **Animations**: Motion.js

## Getting Started

### Prerequisites

- Node.js 16+ and pnpm (or npm/yarn)

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd scholar-lms
   ```

2. Install dependencies:
   ```bash
   pnpm install
   ```

3. Set up environment variables in `.env.development.local`:
   ```
   VITE_GOOGLE_CLIENT_ID=your_google_client_id
   VITE_GOOGLE_ADMIN_EMAILS=admin@example.com
   ```

4. Run the development server:
   ```bash
   pnpm dev
   ```

The app will be available at `http://localhost:3000`

## User Roles

- **Super Admin**: Full system administration, school management
- **School Management**: Register teachers, manage school operations
- **Teachers**: Record grades, attendance, and access collaboration tools

## Default Demo Data

The application comes pre-populated with demo schools, teachers, and students for testing purposes. Use the "Restore Demo Data" button to reset to initial state.

## Development

- Type checking: `pnpm lint`
- Build: `pnpm build`
- Preview: `pnpm preview`

## File Structure

```
src/
├── components/        # React components for different views
├── utils/            # Authentication, email, OAuth utilities
├── types.ts          # TypeScript type definitions
├── App.tsx           # Main application component
├── main.tsx          # Entry point
└── index.css         # Tailwind and custom styles
```

## Security Notes

- Passwords are hashed using bcryptjs with 10 salt rounds
- Email verification is required for non-OAuth registrations
- Data is stored in localStorage (demo mode) - consider backend persistence for production
- Input sanitization is applied to prevent injection attacks
