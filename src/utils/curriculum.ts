import { Teacher, Student, GradeRecord, AttendanceRecord } from '../types';

export interface ClassroomConfig {
  name: string;
  level: 'Early Years' | 'Lower Primary' | 'Upper Primary' | 'Junior High School';
  subjects: string[];
}

export const CURRICULUM_CLASSES: ClassroomConfig[] = [
  // 1. EARLY YEARS (Creche, KG 1 & KG 2)
  {
    name: 'Creche',
    level: 'Early Years',
    subjects: [
      'Language and Literacy (English & Ghanaian Language)',
      'Numeracy',
      'Our World and Our People (OWOP)',
      'Religious and Moral Education (RME)',
      'Creative Arts',
      'Physical Education and Health'
    ]
  },
  {
    name: 'KG 1',
    level: 'Early Years',
    subjects: [
      'Language and Literacy (English & Ghanaian Language)',
      'Numeracy',
      'Our World and Our People (OWOP)',
      'Religious and Moral Education (RME)',
      'Creative Arts',
      'Physical Education and Health'
    ]
  },
  {
    name: 'KG 2',
    level: 'Early Years',
    subjects: [
      'Language and Literacy (English & Ghanaian Language)',
      'Numeracy',
      'Our World and Our People (OWOP)',
      'Religious and Moral Education (RME)',
      'Creative Arts',
      'Physical Education and Health'
    ]
  },
  // 2. LOWER PRIMARY (Basic 1 to Basic 3)
  {
    name: 'Basic 1',
    level: 'Lower Primary',
    subjects: [
      'English Language',
      'Mathematics',
      'Natural Science',
      'Our World and Our People (OWOP)',
      'Ghanaian Language and Culture',
      'Religious and Moral Education (RME)',
      'Creative Arts',
      'History',
      'Physical Education and Health'
    ]
  },
  {
    name: 'Basic 2',
    level: 'Lower Primary',
    subjects: [
      'English Language',
      'Mathematics',
      'Natural Science',
      'Our World and Our People (OWOP)',
      'Ghanaian Language and Culture',
      'Religious and Moral Education (RME)',
      'Creative Arts',
      'History',
      'Physical Education and Health'
    ]
  },
  {
    name: 'Basic 3',
    level: 'Lower Primary',
    subjects: [
      'English Language',
      'Mathematics',
      'Natural Science',
      'Our World and Our People (OWOP)',
      'Ghanaian Language and Culture',
      'Religious and Moral Education (RME)',
      'Creative Arts',
      'History',
      'Physical Education and Health'
    ]
  },
  // 3. UPPER PRIMARY (Basic 4 to Basic 6)
  {
    name: 'Basic 4',
    level: 'Upper Primary',
    subjects: [
      'English Language',
      'Mathematics',
      'Natural Science',
      'Our World and Our People (OWOP)',
      'Ghanaian Language and Culture',
      'Religious and Moral Education (RME)',
      'Creative Arts and Design',
      'Computing',
      'French',
      'History',
      'Physical Education and Health'
    ]
  },
  {
    name: 'Basic 5',
    level: 'Upper Primary',
    subjects: [
      'English Language',
      'Mathematics',
      'Natural Science',
      'Our World and Our People (OWOP)',
      'Ghanaian Language and Culture',
      'Religious and Moral Education (RME)',
      'Creative Arts and Design',
      'Computing',
      'French',
      'History',
      'Physical Education and Health'
    ]
  },
  {
    name: 'Basic 6',
    level: 'Upper Primary',
    subjects: [
      'English Language',
      'Mathematics',
      'Natural Science',
      'Our World and Our People (OWOP)',
      'Ghanaian Language and Culture',
      'Religious and Moral Education (RME)',
      'Creative Arts and Design',
      'Computing',
      'French',
      'History',
      'Physical Education and Health'
    ]
  },
  // 4. JUNIOR HIGH SCHOOL (Basic 7 to Basic 9)
  {
    name: 'Basic 7',
    level: 'Junior High School',
    subjects: [
      'English Language',
      'Mathematics',
      'Integrated Science',
      'Social Studies',
      'Career Technology',
      'Creative Arts and Design',
      'Computing',
      'Ghanaian Language and Culture',
      'Religious and Moral Education (RME)',
      'French'
    ]
  },
  {
    name: 'Basic 8',
    level: 'Junior High School',
    subjects: [
      'English Language',
      'Mathematics',
      'Integrated Science',
      'Social Studies',
      'Career Technology',
      'Creative Arts and Design',
      'Computing',
      'Ghanaian Language and Culture',
      'Religious and Moral Education (RME)',
      'French'
    ]
  },
  {
    name: 'Basic 9',
    level: 'Junior High School',
    subjects: [
      'English Language',
      'Mathematics',
      'Integrated Science',
      'Social Studies',
      'Career Technology',
      'Creative Arts and Design',
      'Computing',
      'Ghanaian Language and Culture',
      'Religious and Moral Education (RME)',
      'French'
    ]
  }
];

export function getSubjectsForClass(className: string): string[] {
  const cfg = CURRICULUM_CLASSES.find(c => c.name.toLowerCase() === className.toLowerCase());
  return cfg ? cfg.subjects : [];
}

export function getLevelForClass(className: string): string {
  const cfg = CURRICULUM_CLASSES.find(c => c.name.toLowerCase() === className.toLowerCase());
  return cfg ? cfg.level : 'Other';
}

const TEACHER_NAMES_BY_LEVEL: Record<string, string[]> = {
  'Early Years': ['Mrs. Beatrice Osei', 'Mr. Kofi Appiah', 'Miss Faustina Mensah'],
  'Lower Primary': ['Mr. Emmanuel Boateng', 'Mrs. Comfort Akufo', 'Miss Grace Danso'],
  'Upper Primary': ['Mr. Samuel Yeboah', 'Mrs. Joyce Bamfo', 'Mr. Daniel Kojo'],
  'Junior High School': ['Mr. Prince Asare', 'Mrs. Evelyn Nyarko', 'Mr. Isaac Owusu']
};

const STUDENT_FIRST_NAMES = ['Kofi', 'Ama', 'Kwame', 'Yaw', 'Akua', 'Adwoa', 'Kwaku', 'Afia', 'Kojo', 'Abena', 'Kwasi', 'Akosua'];
const STUDENT_LAST_NAMES = ['Mensah', 'Osei', 'Appiah', 'Gyasi', 'Agyemang', 'Sarpong', 'Owusu', 'Boateng', 'Yeboah', 'Annan', 'Asare', 'Koomson'];

export interface SeededSchoolData {
  teachers: Teacher[];
  students: Student[];
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
}

export function generateDefaultSchoolData(schoolId: string): SeededSchoolData {
  const teachers: Teacher[] = [];
  const students: Student[] = [];
  const grades: GradeRecord[] = [];
  const attendance: AttendanceRecord[] = [];

  CURRICULUM_CLASSES.forEach((cls, index) => {
    const level = cls.level;
    const teachersList = TEACHER_NAMES_BY_LEVEL[level] || ['Mr. John Doe'];
    const baseTeacherName = teachersList[index % teachersList.length];
    const teacherName = `${baseTeacherName} (${cls.name})`;
    const teacherId = `teacher-${schoolId}-${cls.name.toLowerCase().replace(/\s+/g, '-')}`;
    
    teachers.push({
      id: teacherId,
      schoolId,
      name: teacherName,
      email: `${baseTeacherName.toLowerCase().replace(/[^a-z]/g, '')}.${cls.name.toLowerCase().replace(/\s+/g, '')}@school.edu.gh`,
      department: level === 'Early Years' ? 'Early Years' : level === 'Lower Primary' ? 'Lower Primary' : level === 'Upper Primary' ? 'Upper Primary' : 'Junior High',
      assignedClass: cls.name,
      assignedSubject: cls.subjects[0] // Set the first subject as default primary
    });

    // Create 3 sample students per class
    for (let sIdx = 1; sIdx <= 3; sIdx++) {
      const studentId = `stud-${schoolId}-${cls.name.toLowerCase().replace(/\s+/g, '-')}-${sIdx}`;
      const fName = STUDENT_FIRST_NAMES[(index * 3 + sIdx) % STUDENT_FIRST_NAMES.length];
      const lName = STUDENT_LAST_NAMES[(index * 7 + sIdx * 3) % STUDENT_LAST_NAMES.length];
      const studentName = `${fName} ${lName}`;
      const rollNo = `NAC-${cls.name.replace(/\s+/g, '')}-${100 + sIdx}`;

      students.push({
        id: studentId,
        schoolId,
        class: cls.name,
        name: studentName,
        rollNumber: rollNo
      });

      // Grade for ALL subjects allocated to this class
      cls.subjects.forEach((subj, subIdx) => {
        // Create realistic grades between 72 and 94
        const valSeed = index * 3 + sIdx + subIdx;
        const ass = 72 + Math.floor((Math.sin(valSeed) + 1) * 11);
        const mid = 70 + Math.floor((Math.cos(valSeed + 2) + 1) * 12);
        const fin = 75 + Math.floor((Math.sin(valSeed * 2) + 1) * 9.5);

        grades.push({
          id: `gr-${studentId}-${subj.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
          studentId,
          class: cls.name,
          subject: subj,
          assignments: ass,
          midterm: mid,
          finalExam: fin,
          feedback: 'Exhibited commendable progress across curriculum modules.'
        });
      });

      // Add 3 days of attendance
      const dates = ['2026-07-10', '2026-07-11', '2026-07-12'];
      dates.forEach((date, dIdx) => {
        const status = (dIdx === 1 && sIdx === 2) ? 'absent' : (dIdx === 2 && sIdx === 3) ? 'late' : 'present';
        attendance.push({
          id: `att-${studentId}-${date}`,
          studentId,
          class: cls.name,
          date,
          status
        });
      });
    }
  });

  return { teachers, students, grades, attendance };
}
