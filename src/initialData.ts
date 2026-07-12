import { School, Teacher, Student, GradeRecord, AttendanceRecord, CourseMaterial, FacultyMessage } from './types';
import { generateDefaultSchoolData } from './utils/curriculum';

// Demo data is now optional and not auto-loaded
// Use loadDemoData() function to populate sample data for testing

const schoolId = 'school-nacca-demo';

// Sample/Demo Data - Can be loaded optionally
const demoSchools: School[] = [
  {
    id: schoolId,
    name: 'Accra NaCCA Demonstration School',
    location: 'Accra, Greater Accra Region',
    logoColor: 'indigo',
    departments: ['Early Years', 'Lower Primary', 'Upper Primary', 'Junior High'],
    foundedYear: 2024
  }
];

const seeded = generateDefaultSchoolData(schoolId);

const demoTeachers: Teacher[] = seeded.teachers;
const demoStudents: Student[] = seeded.students;
const demoGrades: GradeRecord[] = seeded.grades;
const demoAttendance: AttendanceRecord[] = seeded.attendance;

const demoMaterials: CourseMaterial[] = [
  {
    id: 'mat-1',
    schoolId,
    department: 'Lower Primary',
    title: 'NaCCA Standards English Language Syllabus',
    type: 'syllabus',
    authorName: 'NaCCA Administrator',
    description: 'National Council for Curriculum and Assessment (NaCCA) standard syllabus guide for Lower Primary English.',
    fileSize: '2.4 MB',
    uploadedAt: '2026-07-01'
  },
  {
    id: 'mat-2',
    schoolId,
    department: 'Junior High',
    title: 'Career Technology Lesson Notes - Term 1',
    type: 'lecture',
    authorName: 'Mrs. Evelyn Nyarko',
    description: 'Detailed lesson notes focusing on basic computing and hand tools for Junior High School Basic 7.',
    fileSize: '4.8 MB',
    uploadedAt: '2026-07-05'
  }
];

const demoMessages: FacultyMessage[] = [
  {
    id: 'msg-1',
    schoolId,
    department: 'Upper Primary',
    authorName: 'Mr. Samuel Yeboah',
    authorRole: 'Upper Primary Head',
    content: 'Welcome to the Upper Primary Department! Please ensure that all grades for Computing and French are uploaded by the end of next week. We will be holding our department review meeting on Friday at 2:00 PM in the staff common room.',
    timestamp: '7/10/2026, 09:30 AM',
    replies: [
      {
        id: 'rep-1',
        authorName: 'Mrs. Joyce Bamfo',
        authorRole: 'Basic 5 Class Teacher',
        content: 'Thank you Mr. Yeboah. My grades for Basic 5 English Language and Mathematics are fully updated. I will wrap up Computing by Tuesday.',
        timestamp: '7/10/2026, 11:15 AM'
      }
    ]
  }
];

// Initialize with empty data - no demo data by default
export const initialSchools: School[] = [];
export const initialTeachers: Teacher[] = [];
export const initialStudents: Student[] = [];
export const initialGrades: GradeRecord[] = [];
export const initialAttendance: AttendanceRecord[] = [];
export const initialMaterials: CourseMaterial[] = [];
export const initialMessages: FacultyMessage[] = [];

/**
 * Load demo data into localStorage for testing
 * This is optional and should be triggered by the user or admin
 */
export const loadDemoData = (): {
  schools: School[];
  teachers: Teacher[];
  students: Student[];
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
  materials: CourseMaterial[];
  messages: FacultyMessage[];
} => {
  return {
    schools: demoSchools,
    teachers: demoTeachers,
    students: demoStudents,
    grades: demoGrades,
    attendance: demoAttendance,
    materials: demoMaterials,
    messages: demoMessages
  };
};
