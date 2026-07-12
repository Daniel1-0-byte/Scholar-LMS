export interface School {
  id: string;
  name: string;
  location: string;
  logoColor: string;
  departments: string[];
  foundedYear: number;
}

export interface Teacher {
  id: string;
  schoolId: string;
  name: string;
  email: string;
  department: string;
  assignedClass: string;
  assignedSubject: string;
}

export interface Student {
  id: string;
  schoolId: string;
  class: string;
  name: string;
  rollNumber: string;
}

export interface GradeRecord {
  id: string;
  studentId: string;
  class: string;
  subject: string;
  assignments: number; // Max 100
  midterm: number;     // Max 100
  finalExam: number;   // Max 100
  feedback?: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  class: string;
  date?: string; // YYYY-MM-DD
  status?: 'present' | 'absent' | 'late';
  term?: 'Term 1' | 'Term 2' | 'Term 3';
  totalDays?: number;
  presentDays?: number;
}

export interface CourseMaterial {
  id: string;
  schoolId: string;
  department: string;
  title: string;
  type: 'syllabus' | 'lecture' | 'assignment' | 'reading';
  authorName: string;
  description: string;
  fileSize: string;
  uploadedAt: string;
}

export interface FacultyMessage {
  id: string;
  schoolId: string;
  department: string;
  authorName: string;
  authorRole: string;
  content: string;
  timestamp: string;
  replies?: FacultyReply[];
}

export interface FacultyReply {
  id: string;
  authorName: string;
  authorRole: string;
  content: string;
  timestamp: string;
}

export interface AbsenteeReport {
  id: string;
  schoolId: string;
  date: string; // YYYY-MM-DD
  studentId: string;
  studentName: string;
  className: string;
  reason: string;
  guardianPhone: string;
  reportedByTeacherId: string;
  reportedByTeacherName: string;
  createdAt: string;
}

export interface ManagementMember {
  id: string;
  schoolId: string;
  name: string;
  email: string;
  role: string; // e.g. 'Principal', 'Vice Principal', 'Registrar'
}

export interface AppUser {
  id: string;
  email: string;
  fullName: string;
  role: 'admin' | 'school_management' | 'teacher';
  schoolId?: string; // If school_management or teacher
  teacherId?: string; // If teacher
  passwordHash?: string;
  emailVerified?: boolean;
  emailVerificationToken?: string;
  googleId?: string; // For OAuth users
}

export interface PendingRegistration {
  id: string;
  email: string;
  fullName: string;
  role: 'school_management' | 'teacher';
  passwordHash: string;
  schoolId?: string;
  verificationToken: string;
  createdAt: string;
  expiresAt: string;
}


