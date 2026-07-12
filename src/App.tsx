import { useState, useEffect } from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { School, Teacher, Student, GradeRecord, AttendanceRecord, CourseMaterial, FacultyMessage, FacultyReply, AbsenteeReport, AppUser, ManagementMember } from './types';
import {
  initialSchools,
  initialTeachers,
  initialStudents,
  initialGrades,
  initialAttendance,
  initialMaterials,
  initialMessages,
  loadDemoData
} from './initialData';
import { generateDefaultSchoolData } from './utils/curriculum';
import { safeJsonParse, initializeGoogleAuthConfig } from './utils/auth';

// Component Imports
import AdminPanel from './components/AdminPanel';
import SchoolDashboard from './components/SchoolDashboard';
import GradebookView from './components/GradebookView';
import AbsenteeReportsView from './components/AbsenteeReportsView';
import AuthScreen from './components/AuthScreen';

// Icons
import {
  GraduationCap,
  ShieldCheck,
  Building2,
  BookOpenCheck,
  Users,
  Compass,
  Grid,
  Sparkles,
  Info,
  AlertCircle,
  Menu,
  X,
  LogOut
} from 'lucide-react';

interface ConfirmConfig {
  title?: string;
  message: string;
  onConfirm: () => void;
  confirmText?: string;
  cancelText?: string;
}

export default function App() {
  // ─── AUTHENTICATION STATE & SESSION PERSISTENCE ─────────────────────────────
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => {
    const saved = localStorage.getItem('scholar_logged_in_user');
    return saved ? safeJsonParse(saved, null) : null;
  });

  // Custom non-blocking confirmation dialog state (bypasses iframe sandbox block)
  const [confirmConfig, setConfirmConfig] = useState<ConfirmConfig | null>(null);

  const showConfirm = (message: string, onConfirm: () => void, title = "Confirm Action") => {
    setConfirmConfig({
      title,
      message,
      onConfirm
    });
  };

  // ─── STATE INITIALIZATION FROM LOCAL STORAGE ───────────────────────────────
  const [schools, setSchools] = useState<School[]>(() => {
    const saved = localStorage.getItem('scholar_schools');
    return saved ? safeJsonParse(saved, initialSchools) : initialSchools;
  });

  const [teachers, setTeachers] = useState<Teacher[]>(() => {
    const saved = localStorage.getItem('scholar_teachers');
    return saved ? safeJsonParse(saved, initialTeachers) : initialTeachers;
  });

  const [students, setStudents] = useState<Student[]>(() => {
    const saved = localStorage.getItem('scholar_students');
    return saved ? safeJsonParse(saved, initialStudents) : initialStudents;
  });

  const [grades, setGrades] = useState<GradeRecord[]>(() => {
    const saved = localStorage.getItem('scholar_grades');
    return saved ? safeJsonParse(saved, initialGrades) : initialGrades;
  });

  const [attendance, setAttendance] = useState<AttendanceRecord[]>(() => {
    const saved = localStorage.getItem('scholar_attendance');
    return saved ? safeJsonParse(saved, initialAttendance) : initialAttendance;
  });

  const [materials, setMaterials] = useState<CourseMaterial[]>(() => {
    const saved = localStorage.getItem('scholar_materials');
    return saved ? safeJsonParse(saved, initialMaterials) : initialMaterials;
  });

  const [discussions, setDiscussions] = useState<FacultyMessage[]>(() => {
    const saved = localStorage.getItem('scholar_discussions');
    return saved ? safeJsonParse(saved, initialMessages) : initialMessages;
  });

  const [absenteeReports, setAbsenteeReports] = useState<AbsenteeReport[]>(() => {
    const saved = localStorage.getItem('scholar_absentee_reports');
    return saved ? safeJsonParse(saved, []) : [];
  });

  const [managementMembers, setManagementMembers] = useState<ManagementMember[]>(() => {
    const saved = localStorage.getItem('scholar_management_members');
    return saved ? safeJsonParse(saved, []) : [];
  });

  // ─── INITIALIZATION & SYNCHRONIZATION EFFECTS ──────────────────────────────
  useEffect(() => {
    // Initialize Google OAuth configuration on app load
    initializeGoogleAuthConfig();
  }, []);

  useEffect(() => {
    localStorage.setItem('scholar_schools', JSON.stringify(schools));
  }, [schools]);

  useEffect(() => {
    localStorage.setItem('scholar_management_members', JSON.stringify(managementMembers));
  }, [managementMembers]);

  useEffect(() => {
    localStorage.setItem('scholar_teachers', JSON.stringify(teachers));
  }, [teachers]);

  useEffect(() => {
    localStorage.setItem('scholar_students', JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem('scholar_grades', JSON.stringify(grades));
  }, [grades]);

  useEffect(() => {
    localStorage.setItem('scholar_attendance', JSON.stringify(attendance));
  }, [attendance]);

  useEffect(() => {
    localStorage.setItem('scholar_materials', JSON.stringify(materials));
  }, [materials]);

  useEffect(() => {
    localStorage.setItem('scholar_discussions', JSON.stringify(discussions));
  }, [discussions]);

  useEffect(() => {
    localStorage.setItem('scholar_absentee_reports', JSON.stringify(absenteeReports));
  }, [absenteeReports]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('scholar_logged_in_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('scholar_logged_in_user');
    }
  }, [currentUser]);

  const [currentTerm, setCurrentTerm] = useState<'Term 1' | 'Term 2' | 'Term 3'>(() => {
    const saved = localStorage.getItem('scholar_current_term');
    return (saved === 'Term 1' || saved === 'Term 2' || saved === 'Term 3') ? saved : 'Term 1';
  });

  useEffect(() => {
    localStorage.setItem('scholar_current_term', currentTerm);
  }, [currentTerm]);

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // ─── ACTIVE VIEWPORT CONTROLS ───────────────────────────────────────────────
  type UserRole = 'admin' | 'school_management' | 'teacher' | 'collaboration';
  const [currentRole, setCurrentRole] = useState<UserRole>(() => {
    // Default workspace viewport based on logged-in user role
    const savedUserStr = localStorage.getItem('scholar_logged_in_user');
    if (savedUserStr) {
      const savedUser = safeJsonParse(savedUserStr, null);
      if (savedUser && savedUser.role === 'school_management') return 'school_management';
      if (savedUser && savedUser.role === 'teacher') return 'teacher';
    }
    return 'admin';
  });

  const [selectedSchoolId, setSelectedSchoolId] = useState<string>(() => {
    const saved = localStorage.getItem('scholar_schools');
    const parsedSchools = saved ? safeJsonParse(saved, initialSchools) : initialSchools;
    return parsedSchools[0]?.id || '';
  });
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(() => {
    const saved = localStorage.getItem('scholar_teachers');
    const parsedTeachers = saved ? safeJsonParse(saved, initialTeachers) : initialTeachers;
    return parsedTeachers[0]?.id || '';
  });
  const [selectedDepartment, setSelectedDepartment] = useState<string>(() => {
    const saved = localStorage.getItem('scholar_schools');
    const parsedSchools = saved ? safeJsonParse(saved, initialSchools) : initialSchools;
    return parsedSchools[0]?.departments?.[0] || 'Mathematics';
  });

  // Active School and Teacher getters
  const activeSchool = schools.find(s => s.id === selectedSchoolId) || schools[0];
  const activeTeacher = teachers.find(t => t.id === selectedTeacherId) || teachers[0];

  // ─── HANDLERS & MODIFIERS ──────────────────────────────────────────────────

  // Add School (Admin)
  const handleRegisterSchool = (newSchool: Omit<School, 'id'>) => {
    const schoolId = `school-${Date.now()}`;
    const schoolObj: School = {
      id: schoolId,
      ...newSchool,
      departments: ['Early Years', 'Lower Primary', 'Upper Primary', 'Junior High']
    };
    
    setSchools(prev => {
      const updated = [...prev, schoolObj];
      if (prev.length === 0) {
        setSelectedSchoolId(schoolId);
        setSelectedDepartment('Early Years');
      }
      return updated;
    });

    // Automatically seed all 12 classrooms, class teachers, students, and NaCCA standard subjects!
    const seeded = generateDefaultSchoolData(schoolId);
    setTeachers(prev => [...prev, ...seeded.teachers]);
    setStudents(prev => [...prev, ...seeded.students]);
    setGrades(prev => [...prev, ...seeded.grades]);
    setAttendance(prev => [...prev, ...seeded.attendance]);
  };

  // Add Teacher (School Management)
  const handleRegisterTeacher = (newTeacher: Omit<Teacher, 'id' | 'schoolId'>) => {
    const teacherId = `teacher-${Date.now()}`;
    const teacherObj: Teacher = {
      id: teacherId,
      schoolId: selectedSchoolId,
      ...newTeacher
    };
    
    setTeachers(prev => {
      const updated = [...prev, teacherObj];
      if (prev.length === 0 || !selectedTeacherId) {
        setSelectedTeacherId(teacherId);
      }
      return updated;
    });

    // Check if we need to add seed students for their newly registered class if they don't exist
    const classExists = students.some(s => s.schoolId === selectedSchoolId && s.class === newTeacher.assignedClass);
    if (!classExists) {
      const sampleNames = ['Alice Johnson', 'Bob Thompson', 'Charlie Evans', 'Grace Hopper', 'Alan Turing'];
      const newStuds: Student[] = sampleNames.map((name, idx) => ({
        id: `stud-${teacherId}-${idx}`,
        schoolId: selectedSchoolId,
        class: newTeacher.assignedClass,
        name,
        rollNumber: `PC-${String(1000 + Math.floor(Math.random() * 900))}`
      }));

      const newGrades: GradeRecord[] = newStuds.map(st => ({
        id: `gr-${st.id}-${Date.now()}`,
        studentId: st.id,
        class: st.class,
        subject: newTeacher.assignedSubject,
        assignments: 85,
        midterm: 80,
        finalExam: 82,
        feedback: 'Class record initialized.'
      }));

      setStudents(prev => [...prev, ...newStuds]);
      setGrades(prev => [...prev, ...newGrades]);
    }
  };

  // Update Grade Record (Teacher Gradebook)
  const handleUpdateGrade = (updatedGrade: GradeRecord) => {
    setGrades(grades.map(g => g.id === updatedGrade.id ? updatedGrade : g));
  };

  // Add Gradebook Record (if none exists)
  const handleAddGradeRecord = (studentId: string, subject: string, assignments: number, midterm: number, finalExam: number, feedback?: string) => {
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const newGrade: GradeRecord = {
      id: `gr-${studentId}-${subject.replace(/\s+/g, '-')}-${Date.now()}`,
      studentId,
      class: student.class,
      subject,
      assignments,
      midterm,
      finalExam,
      feedback
    };
    setGrades([...grades, newGrade]);
  };

  // Update or Add Attendance Record (Teacher Gradebook)
  const handleUpdateAttendance = (updatedAttendance: AttendanceRecord) => {
    const exists = attendance.some(a => a.studentId === updatedAttendance.studentId && a.date === updatedAttendance.date);
    if (exists) {
      setAttendance(attendance.map(a => (a.studentId === updatedAttendance.studentId && a.date === updatedAttendance.date) ? updatedAttendance : a));
    } else {
      setAttendance([...attendance, updatedAttendance]);
    }
  };

  // Add Course Material (Faculty Space)
  const handleAddMaterial = (material: Omit<CourseMaterial, 'id' | 'schoolId' | 'department' | 'uploadedAt'>) => {
    const materialObj: CourseMaterial = {
      id: `mat-${Date.now()}`,
      schoolId: selectedSchoolId,
      department: selectedDepartment,
      uploadedAt: new Date().toISOString().split('T')[0],
      ...material
    };
    setMaterials([...materials, materialObj]);
  };

  // Add Absentee Report
  const handleAddAbsenteeReport = (report: Omit<AbsenteeReport, 'id' | 'createdAt'>) => {
    const reportObj: AbsenteeReport = {
      id: `rep-abs-${Date.now()}`,
      createdAt: new Date().toISOString(),
      ...report
    };
    setAbsenteeReports(prev => [reportObj, ...prev]);
  };

  // Delete Absentee Report
  const handleDeleteAbsenteeReport = (id: string) => {
    setAbsenteeReports(prev => prev.filter(r => r.id !== id));
  };

  // Add Faculty Discussion Thread (Faculty Space)
  const handleAddMessage = (content: string, authorName: string, authorRole: string) => {
    const messageObj: FacultyMessage = {
      id: `msg-${Date.now()}`,
      schoolId: selectedSchoolId,
      department: selectedDepartment,
      authorName,
      authorRole,
      content,
      timestamp: new Date().toLocaleDateString('en-US') + ' ' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      replies: []
    };
    setDiscussions([...discussions, messageObj]);
  };

  // Add Reply to Thread (Faculty Space)
  const handleAddReply = (messageId: string, content: string, authorName: string, authorRole: string) => {
    const replyObj: FacultyReply = {
      id: `rep-${Date.now()}`,
      authorName,
      authorRole,
      content,
      timestamp: new Date().toLocaleDateString('en-US') + ' ' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    };

    setDiscussions(discussions.map(msg => {
      if (msg.id === messageId) {
        return {
          ...msg,
          replies: [...(msg.replies || []), replyObj]
        };
      }
      return msg;
    }));
  };

  // Delete School (Admin oversight)
  const handleDeleteSchool = (schoolId: string) => {
    setSchools(prev => prev.filter(s => s.id !== schoolId));
    setTeachers(prev => prev.filter(t => t.schoolId !== schoolId));
    setStudents(prev => prev.filter(st => st.schoolId !== schoolId));
    setManagementMembers(prev => prev.filter(m => m.schoolId !== schoolId));
  };

  // Register Management Member (Admin panel)
  const handleRegisterManagementMember = (newMember: Omit<ManagementMember, 'id'>) => {
    const memberObj: ManagementMember = {
      id: `mgt-${Date.now()}`,
      ...newMember
    };
    setManagementMembers(prev => [...prev, memberObj]);
  };

  // Delete Management Member (Admin panel oversight)
  const handleDeleteManagementMember = (id: string) => {
    setManagementMembers(prev => prev.filter(m => m.id !== id));
  };

  // Delete Teacher (Management oversight)
  const handleDeleteTeacher = (teacherId: string) => {
    setTeachers(prev => prev.filter(t => t.id !== teacherId));
  };

  // Delete Student (Teacher and Management cascading)
  const handleDeleteStudent = (studentId: string) => {
    setStudents(prev => prev.filter(s => s.id !== studentId));
    setGrades(prev => prev.filter(g => g.studentId !== studentId));
    setAttendance(prev => prev.filter(a => a.studentId !== studentId));
    setAbsenteeReports(prev => prev.filter(r => r.studentId !== studentId));
  };

  // Login session success callback
  const handleLoginSuccess = (user: AppUser) => {
    setCurrentUser(user);
    if (user.role === 'admin') {
      setCurrentRole('admin');
    } else if (user.role === 'school_management') {
      if (user.schoolId) {
        setSelectedSchoolId(user.schoolId);
      }
      setCurrentRole('school_management');
    } else if (user.role === 'teacher') {
      if (user.schoolId) {
        setSelectedSchoolId(user.schoolId);
      }
      if (user.teacherId) {
        setSelectedTeacherId(user.teacherId);
      }
      setCurrentRole('teacher');
    }
  };

  // Inline school registration for empty system
  const handleRegisterSchoolInline = (name: string, location: string): School => {
    const schoolId = `school-${Date.now()}`;
    const newSchool: School = {
      id: schoolId,
      name,
      location,
      logoColor: 'indigo',
      departments: ['Early Years', 'Lower Primary', 'Upper Primary', 'Junior High'],
      foundedYear: 2026
    };
    setSchools(prev => {
      const updated = [...prev, newSchool];
      setSelectedSchoolId(schoolId);
      setSelectedDepartment('Early Years');
      return updated;
    });

    const seeded = generateDefaultSchoolData(schoolId);
    setTeachers(prev => [...prev, ...seeded.teachers]);
    setStudents(prev => [...prev, ...seeded.students]);
    setGrades(prev => [...prev, ...seeded.grades]);
    setAttendance(prev => [...prev, ...seeded.attendance]);

    return newSchool;
  };

  // Switch role and pre-initialize target attributes
  const handleSelectRole = (role: UserRole, teacherId?: string, dept?: string) => {
    setCurrentRole(role);
    if (teacherId) {
      setSelectedTeacherId(teacherId);
      // Automatically map school ID for this teacher
      const tchr = teachers.find(t => t.id === teacherId);
      if (tchr) {
        setSelectedSchoolId(tchr.schoolId);
      }
    }
    if (dept) {
      setSelectedDepartment(dept);
    }
  };

  // Clear local storage and reset all state back to initial values (useful for demo/testing)
  const handleResetData = () => {
    showConfirm(
      "Are you sure you want to restore default demo data? This will clear any entries you made.",
      () => {
        localStorage.removeItem('scholar_schools');
        localStorage.removeItem('scholar_teachers');
        localStorage.removeItem('scholar_students');
        localStorage.removeItem('scholar_grades');
        localStorage.removeItem('scholar_attendance');
        localStorage.removeItem('scholar_materials');
        localStorage.removeItem('scholar_discussions');
        localStorage.removeItem('scholar_absentee_reports');
        localStorage.removeItem('scholar_management_members');
        localStorage.removeItem('scholar_logged_in_user');

        setSchools(initialSchools);
        setTeachers(initialTeachers);
        setStudents(initialStudents);
        setGrades(initialGrades);
        setAttendance(initialAttendance);
        setMaterials(initialMaterials);
        setDiscussions(initialMessages);
        setAbsenteeReports([]);
        setManagementMembers([]);
        setCurrentUser(null);

        setCurrentRole('admin');
        setSelectedSchoolId('');
        setSelectedTeacherId('');
        setSelectedDepartment('Mathematics');
      },
      "Restore Demo Data"
    );
  };

  if (!currentUser) {
    const clientId = typeof localStorage !== 'undefined' 
      ? localStorage.getItem('scholar_google_client_id') || (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID || ''
      : '';
    
    return (
      <GoogleOAuthProvider clientId={clientId}>
        <AuthScreen
          schools={schools}
          teachers={teachers}
          onLoginSuccess={handleLoginSuccess}
        />
      </GoogleOAuthProvider>
    );
  }

  const renderSidebarContent = (isMobile = false) => {
    return (
      <div className="flex flex-col h-full bg-slate-950 text-slate-100">
        {/* Brand / Logo */}
        <div className="p-6 border-b border-slate-900 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center font-black text-lg text-white shadow-xs">S</div>
            <div>
              <h1 className="text-lg font-black tracking-tight text-white leading-none">Scholar</h1>
              <span className="block text-[9px] text-slate-400 font-extrabold tracking-wider uppercase leading-none mt-1">LMS Enterprise</span>
            </div>
          </div>
          {isMobile && (
            <button
              onClick={() => setMobileSidebarOpen(false)}
              className="p-1.5 rounded-lg bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors focus:outline-none cursor-pointer flex items-center justify-center"
              aria-label="Close sidebar"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Sidebar Scrollable Nav */}
        <nav className="flex-grow p-4 space-y-1.5 overflow-y-auto">
          <div className="px-3 pb-2 text-[10px] tracking-widest font-extrabold uppercase text-slate-500">
            System Workspace
          </div>
          
          {currentUser?.role === 'admin' && (
            <button
              onClick={() => {
                handleSelectRole('admin');
                if (isMobile) setMobileSidebarOpen(false);
              }}
              className={`w-full text-left rounded-lg px-3 py-2 text-sm font-semibold transition-all flex items-center gap-2.5 cursor-pointer ${
                currentRole === 'admin' 
                  ? 'bg-indigo-600 text-white shadow-sm font-bold' 
                  : 'text-slate-300 hover:bg-slate-900 hover:text-white hover:translate-x-1'
              }`}
            >
              <ShieldCheck size={16} className={currentRole === 'admin' ? 'text-white' : 'text-slate-400'} />
              System Overview
            </button>
          )}

          {(currentUser?.role === 'admin' || currentUser?.role === 'school_management') && (
            <button
              onClick={() => {
                handleSelectRole('school_management');
                if (isMobile) setMobileSidebarOpen(false);
              }}
              className={`w-full text-left rounded-lg px-3 py-2 text-sm font-semibold transition-all flex items-center gap-2.5 cursor-pointer ${
                currentRole === 'school_management' 
                  ? 'bg-indigo-600 text-white shadow-sm font-bold' 
                  : 'text-slate-300 hover:bg-slate-900 hover:text-white hover:translate-x-1'
              }`}
            >
              <Building2 size={16} className={currentRole === 'school_management' ? 'text-white' : 'text-slate-400'} />
              School Registry
            </button>
          )}

          {(currentUser?.role === 'admin' || currentUser?.role === 'teacher') && (
            <button
              onClick={() => {
                handleSelectRole('teacher');
                if (isMobile) setMobileSidebarOpen(false);
              }}
              className={`w-full text-left rounded-lg px-3 py-2 text-sm font-semibold transition-all flex items-center gap-2.5 cursor-pointer ${
                currentRole === 'teacher' 
                  ? 'bg-indigo-600 text-white shadow-sm font-bold' 
                  : 'text-slate-300 hover:bg-slate-900 hover:text-white hover:translate-x-1'
              }`}
            >
              <BookOpenCheck size={16} className={currentRole === 'teacher' ? 'text-white' : 'text-slate-400'} />
              Faculty Network
            </button>
          )}

          <button
            onClick={() => {
              handleSelectRole('collaboration');
              if (isMobile) setMobileSidebarOpen(false);
            }}
            className={`w-full text-left rounded-lg px-3 py-2 text-sm font-semibold transition-all flex items-center gap-2.5 cursor-pointer ${
              currentRole === 'collaboration' 
                ? 'bg-indigo-600 text-white shadow-sm font-bold' 
                : 'text-slate-300 hover:bg-slate-900 hover:text-white hover:translate-x-1'
            }`}
          >
            <Users size={16} className={currentRole === 'collaboration' ? 'text-white' : 'text-slate-400'} />
            Consolidated Reports
          </button>

          {/* Active Workspace Controls */}
          <div className="pt-6 border-t border-slate-900 mt-6 space-y-4">
            <div className="px-3 text-[10px] tracking-widest font-extrabold uppercase text-slate-500">
              Active Scope
            </div>

            {currentRole !== 'admin' && (
              <div className="px-3 space-y-1.5">
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase">School</label>
                <select
                  disabled={currentUser?.role !== 'admin'}
                  value={selectedSchoolId}
                  onChange={e => {
                    setSelectedSchoolId(e.target.value);
                    const matchTeacher = teachers.find(t => t.schoolId === e.target.value);
                    if (matchTeacher) {
                      setSelectedTeacherId(matchTeacher.id);
                    }
                  }}
                  className="w-full bg-slate-900 border border-slate-800 text-slate-100 text-xs px-2.5 py-2 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-60 cursor-pointer"
                >
                  {schools.map(s => (
                    <option key={s.id} value={s.id} className="text-slate-900">{s.name}</option>
                  ))}
                </select>
              </div>
            )}

            {currentRole === 'teacher' && (
              <div className="px-3 space-y-1.5">
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase">Instructor</label>
                <select
                  disabled={currentUser?.role !== 'admin'}
                  value={selectedTeacherId}
                  onChange={e => setSelectedTeacherId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 text-slate-100 text-xs px-2.5 py-2 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-60 cursor-pointer"
                >
                  {teachers.filter(t => t.schoolId === selectedSchoolId).map(t => (
                    <option key={t.id} value={t.id} className="text-slate-900">{t.name} ({t.assignedClass})</option>
                  ))}
                </select>
              </div>
            )}

            {currentRole === 'collaboration' && (
              <div className="px-3 space-y-1.5">
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase">Department</label>
                <select
                  value={selectedDepartment}
                  onChange={e => setSelectedDepartment(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 text-slate-100 text-xs px-2.5 py-2 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                >
                  {activeSchool?.departments.map(d => (
                    <option key={d} value={d} className="text-slate-900">{d}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="pt-6 border-t border-slate-900 mt-6 space-y-1">
            <div className="px-3 pb-1 text-[10px] tracking-widest font-extrabold uppercase text-slate-500">
              System Admin
            </div>
            <button
              onClick={() => {
                handleResetData();
                if (isMobile) setMobileSidebarOpen(false);
              }}
              className="w-full text-left rounded-lg px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-slate-900 hover:text-rose-300 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Sparkles size={14} />
              Reset Demo Data
            </button>
          </div>
        </nav>

        {/* Logged-In User Profile Card */}
        <div className="p-4 border-t border-slate-900 space-y-2.5 bg-slate-900/30">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-slate-900 flex items-center justify-center border border-indigo-500 font-bold text-xs text-indigo-300 uppercase">
              {currentUser?.fullName ? currentUser.fullName.substring(0, 2) : 'US'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-100 truncate">{currentUser?.fullName || 'Scholar User'}</p>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider truncate">
                {currentUser?.role === 'admin' ? 'Super Admin' : currentUser?.role === 'school_management' ? 'Management' : 'Class Teacher'}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              showConfirm(
                "Are you sure you want to end your current session?",
                () => {
                  setCurrentUser(null);
                  setCurrentRole('admin');
                  if (isMobile) setMobileSidebarOpen(false);
                },
                "End Session"
              );
            }}
            className="w-full py-2 bg-slate-900 hover:bg-slate-800 hover:text-white text-slate-300 border border-slate-800 hover:border-slate-700 rounded-lg text-center text-[10px] font-bold transition-all uppercase tracking-wider cursor-pointer flex items-center justify-center gap-1.5"
          >
            <LogOut size={12} className="text-slate-400" />
            Logout Session
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* ─── SIDEBAR: DEEP SLATE FOR AUTHORITY (DESKTOP) ───────────────────── */}
      <aside className="w-64 bg-slate-950 text-white flex-shrink-0 hidden lg:flex flex-col border-r border-slate-900 sticky top-0 h-screen">
        {renderSidebarContent(false)}
      </aside>

      {/* ─── MOBILE DRAWER (SIDEBAR OVERLAY) ────────────────────────────────── */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          {/* Backdrop */}
          <div
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-300"
          />
          
          {/* Drawer Content */}
          <aside className="relative flex flex-col w-64 max-w-xs h-full bg-slate-950 text-white border-r border-slate-900 shadow-2xl z-50 animate-slide-right">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* ─── MAIN CONTENT CONTAINER ────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-h-screen overflow-x-hidden">
        
        {/* Top Header Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center gap-1 sm:gap-2 text-slate-500 text-xs sm:text-sm font-medium">
            {/* Hamburger menu for mobile */}
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 mr-1 cursor-pointer flex items-center justify-center transition-all"
              aria-label="Open sidebar"
            >
              <Menu size={20} />
            </button>

            {/* Small mobile brand indicator to replace the old bulky bar */}
            <div className="flex lg:hidden items-center gap-1.5 mr-2 font-black text-slate-900 tracking-tight text-sm">
              <span className="w-5 h-5 bg-indigo-600 rounded flex items-center justify-center text-[10px] text-white">S</span>
              <span className="hidden xs:inline">Scholar</span>
              <span className="text-slate-300 hidden xs:inline">/</span>
            </div>

            <span className="font-bold text-slate-900 truncate max-w-[150px] sm:max-w-none">
              {currentRole === 'admin' && 'System Overview'}
              {currentRole === 'school_management' && `${activeSchool?.name || 'School'} Registry`}
              {currentRole === 'teacher' && `${activeTeacher?.name || 'Teacher'} Faculty`}
              {currentRole === 'collaboration' && 'Consolidated Reports'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4">
            {/* Academic Term Selection Dropdown */}
            <div className="flex items-center gap-1.5 sm:gap-2 bg-indigo-50 border border-indigo-100/80 rounded-xl px-2 py-1 sm:px-3 sm:py-1.5 shadow-3xs">
              <span className="text-[9px] sm:text-[10px] font-extrabold uppercase text-indigo-500 tracking-wider">Term:</span>
              <select
                value={currentTerm}
                onChange={(e) => setCurrentTerm(e.target.value as 'Term 1' | 'Term 2' | 'Term 3')}
                className="bg-transparent text-xs font-bold text-indigo-900 focus:outline-none cursor-pointer pr-1"
              >
                <option value="Term 1" className="font-bold text-slate-800">Term 1</option>
                <option value="Term 2" className="font-bold text-slate-800">Term 2</option>
                <option value="Term 3" className="font-bold text-slate-800">Term 3</option>
              </select>
            </div>

            <div className="text-right hidden sm:block">
              <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none">Global Server</span>
              <span className="text-xs font-bold text-emerald-600 inline-flex items-center gap-1.5 mt-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Online
              </span>
            </div>
          </div>
        </header>

        {/* ─── WORKSPACE CONTENT AREA ────────────────────────────────────────── */}
        <main className="flex-grow p-4 sm:p-8 space-y-6">
          
          {/* Helper Informational Intro Card in Theme styling */}
          <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm flex items-start gap-4 animate-fade-in">
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-lg flex-shrink-0">
              <Info size={20} className="stroke-[2.5]" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-sm">Workspace Context / {currentRole === 'admin' ? 'System Overview' : currentRole === 'school_management' ? 'School Registry' : currentRole === 'teacher' ? 'Faculty Network' : 'Consolidated Reports'}</h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {currentRole === 'admin' && "You are viewing as System Admin. You can register new school districts, view real-time performance audits across all schools, and click 'Enter Dashboard' on any school card to oversee its individual portal."}
                {currentRole === 'school_management' && `You are viewing as ${activeSchool?.name} School Management. You can register class teachers, configure specific departments, and view detailed analytical comparisons across all school classes.`}
                {currentRole === 'teacher' && `You are viewing as teacher ${activeTeacher?.name}. Update student grades in the class spreadsheet ledger, or toggle attendance status records directly on previous and current dates.`}
                {currentRole === 'collaboration' && `You are viewing the ${selectedDepartment} Department Faculty Board. Upload course syllabi, lecture slides, and supplementary supplementary reading materials, or post messages to peer forums.`}
              </p>
            </div>
          </div>

          {/* Dynamic View Routing */}
          <div className="min-h-[400px] animate-slide-up">
            {schools.length === 0 && currentRole !== 'admin' ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-lg mx-auto my-12 shadow-sm space-y-4">
                <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto">
                  <Building2 size={32} />
                </div>
                <h3 className="text-lg font-bold text-slate-800">No Schools Registered Yet</h3>
                <p className="text-sm text-slate-500 leading-relaxed">
                  There are currently no academic institutions in the system. Please register your first school in the <span className="font-semibold text-indigo-600">System Overview</span> tab to activate this workspace.
                </p>
                <button
                  onClick={() => setCurrentRole('admin')}
                  className="px-4 py-2 bg-indigo-600 text-white font-semibold text-xs rounded-lg hover:bg-indigo-700 transition-all uppercase tracking-wider"
                >
                  Go to System Overview
                </button>
              </div>
            ) : (
              <>
                {currentRole === 'admin' && (
                  <AdminPanel
                    schools={schools}
                    teachers={teachers}
                    students={students}
                    grades={grades}
                    attendance={attendance}
                    managementMembers={managementMembers}
                    onRegisterSchool={handleRegisterSchool}
                    onDeleteSchool={handleDeleteSchool}
                    onRegisterManagementMember={handleRegisterManagementMember}
                    onDeleteManagementMember={handleDeleteManagementMember}
                    onSelectSchool={(schoolId) => {
                      setSelectedSchoolId(schoolId);
                      const matchTeacher = teachers.find(t => t.schoolId === schoolId);
                      if (matchTeacher) {
                        setSelectedTeacherId(matchTeacher.id);
                      }
                      setCurrentRole('school_management');
                    }}
                    showConfirm={showConfirm}
                  />
                )}

                {currentRole === 'school_management' && (
                  <SchoolDashboard
                    school={activeSchool}
                    teachers={teachers}
                    students={students}
                    grades={grades}
                    attendance={attendance}
                    currentTerm={currentTerm}
                    onRegisterTeacher={handleRegisterTeacher}
                    onDeleteTeacher={handleDeleteTeacher}
                    onSelectRole={handleSelectRole}
                    onBackToAdmin={() => setCurrentRole('admin')}
                    isAdminOversight={currentUser?.role === 'admin'}
                    showConfirm={showConfirm}
                  />
                )}

                {currentRole === 'teacher' && (
                  !activeTeacher ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-lg mx-auto my-12 shadow-sm space-y-4">
                      <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto">
                        <Users size={32} />
                      </div>
                      <h3 className="text-lg font-bold text-slate-800">No Teachers Registered</h3>
                      <p className="text-sm text-slate-500 leading-relaxed">
                        There are no teachers registered in the current school system yet. Please contact your school administrator or school management to register your faculty profile and set up class spreadsheets.
                      </p>
                      {(currentUser?.role === 'admin' || currentUser?.role === 'school_management') && (
                        <button
                          onClick={() => setCurrentRole('school_management')}
                          className="px-4 py-2 bg-indigo-600 text-white font-semibold text-xs rounded-lg hover:bg-indigo-700 transition-all uppercase tracking-wider"
                        >
                          Go to School Registry
                        </button>
                      )}
                    </div>
                  ) : (
                    <GradebookView
                      teacher={activeTeacher}
                      students={students}
                      grades={grades}
                      attendance={attendance}
                      currentTerm={currentTerm}
                      onUpdateGrade={handleUpdateGrade}
                      onUpdateAttendance={handleUpdateAttendance}
                      onAddGradeRecord={handleAddGradeRecord}
                      onDeleteStudent={handleDeleteStudent}
                      onBackToSchool={() => {
                        if (currentUser?.role === 'admin' || currentUser?.role === 'school_management') {
                          setCurrentRole('school_management');
                        }
                      }}
                      showConfirm={showConfirm}
                    />
                  )
                )}

                {currentRole === 'collaboration' && (
                  <AbsenteeReportsView
                    schools={schools}
                    teachers={teachers}
                    students={students}
                    reports={absenteeReports}
                    onAddReport={handleAddAbsenteeReport}
                    onDeleteReport={handleDeleteAbsenteeReport}
                    activeSchool={activeSchool}
                    activeTeacher={activeTeacher}
                    systemRole={currentRole}
                  />
                )}
              </>
            )}
          </div>

        </main>

        {/* ─── SYSTEM FOOTER ────────────────────────────────────────────────── */}
        <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs font-semibold text-slate-400 mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span>&copy; 2026 Scholar LMS. All rights reserved.</span>
            <div className="flex gap-4">
              <span className="hover:text-slate-600 cursor-pointer">Security Compliance</span>
              <span>&bull;</span>
              <span className="hover:text-slate-600 cursor-pointer">System Terms</span>
              <span>&bull;</span>
              <span className="hover:text-slate-600 cursor-pointer">Privacy Charter</span>
            </div>
          </div>
        </footer>

      </div>

      {/* ─── CUSTOM CONFIRMATION MODAL ───────────────────────────────────────── */}
      {confirmConfig && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full shadow-2xl p-6 space-y-4 animate-scale-up">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100 flex-shrink-0">
                <AlertCircle size={20} />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-slate-900 text-sm md:text-base">
                  {confirmConfig.title || "Confirm Action"}
                </h3>
                <p className="text-slate-500 text-xs md:text-sm leading-relaxed">
                  {confirmConfig.message}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setConfirmConfig(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition-all cursor-pointer"
              >
                {confirmConfig.cancelText || "Cancel"}
              </button>
              <button
                onClick={() => {
                  confirmConfig.onConfirm();
                  setConfirmConfig(null);
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg transition-all shadow-sm shadow-indigo-100 cursor-pointer"
              >
                {confirmConfig.confirmText || "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
