import React, { useState } from 'react';
import { School, Teacher, Student, GradeRecord, AttendanceRecord } from '../types';
import { Users, BookOpen, GraduationCap, ArrowLeft, Plus, Mail, BookOpenCheck, PieChart, Landmark, Calendar, BarChart2, Trash2, Download } from 'lucide-react';
import { exportToCSV } from '../utils/csv';
import { CURRICULUM_CLASSES, getSubjectsForClass } from '../utils/curriculum';

interface SchoolDashboardProps {
  school: School;
  teachers: Teacher[];
  students: Student[];
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
  currentTerm?: 'Term 1' | 'Term 2' | 'Term 3';
  onRegisterTeacher: (newTeacher: Omit<Teacher, 'id' | 'schoolId'>) => void;
  onDeleteTeacher: (teacherId: string) => void;
  onSelectRole: (role: 'admin' | 'school_management' | 'teacher' | 'collaboration', teacherId?: string, department?: string) => void;
  onBackToAdmin: () => void;
  isAdminOversight: boolean;
  showConfirm?: (message: string, onConfirm: () => void, title?: string) => void;
}

export default function SchoolDashboard({
  school,
  teachers,
  students,
  grades,
  attendance,
  currentTerm,
  onRegisterTeacher,
  onDeleteTeacher,
  onSelectRole,
  onBackToAdmin,
  isAdminOversight,
  showConfirm
}: SchoolDashboardProps) {
  const [isRegisteringTeacher, setIsRegisteringTeacher] = useState(false);
  const [tName, setTName] = useState('');
  const [tEmail, setTEmail] = useState('');
  const [tDept, setTDept] = useState('Early Years');
  const [tClass, setTClass] = useState('Creche');
  const [tSubject, setTSubject] = useState('Language and Literacy (English & Ghanaian Language)');

  const [activeTab, setActiveTab] = useState<'overview' | 'teachers' | 'analytics'>('overview');

  const schoolTeaches = school ? teachers.filter(t => t.schoolId === school.id) : [];
  const schoolStuds = school ? students.filter(s => s.schoolId === school.id) : [];
  const schoolStudIds = schoolStuds.map(s => s.id);
  const schoolGrades = grades.filter(g => schoolStudIds.includes(g.studentId));
  const schoolAtts = attendance.filter(a => schoolStudIds.includes(a.studentId));

  // --- STATS CALCULATIONS ---
  // School Grade Average
  const totalMarksSum = schoolGrades.reduce((acc, g) => acc + ((g.assignments + g.midterm + g.finalExam) / 3), 0);
  const schoolAvgGrade = schoolGrades.length > 0 ? Math.round(totalMarksSum / schoolGrades.length) : 0;

  // Helper to compute attendance rate for a set of student IDs and a specific term
  const calculateAttendanceRateForStudents = (studentIds: string[], term: 'Term 1' | 'Term 2' | 'Term 3') => {
    // Check if there are term summaries for these students and term
    const termSummaries = schoolAtts.filter(a => studentIds.includes(a.studentId) && a.term === term);
    if (termSummaries.length > 0) {
      let totalDays = 0;
      let presentDays = 0;
      termSummaries.forEach(s => {
        totalDays += s.totalDays || 0;
        presentDays += s.presentDays || 0;
      });
      return totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;
    } else {
      // Fallback to day-by-day status records
      const dailyAtts = schoolAtts.filter(a => studentIds.includes(a.studentId) && !a.term);
      const totalDays = dailyAtts.length;
      const presentDays = dailyAtts.filter(a => a.status === 'present' || a.status === 'late').length;
      return totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;
    }
  };

  // School Attendance Average
  const schoolAttRate = calculateAttendanceRateForStudents(schoolStudIds, currentTerm || 'Term 1');

  // Classes list
  const uniqueClasses = Array.from(new Set(schoolStuds.map(s => s.class)));

  // Perform calculations for each Class in this school
  const classAnalytics = uniqueClasses.map(clsName => {
    const classStuds = schoolStuds.filter(s => s.class === clsName);
    const classStudIds = classStuds.map(s => s.id);
    const classGrades = schoolGrades.filter(g => classStudIds.includes(g.studentId));

    // Attendance
    const attRate = calculateAttendanceRateForStudents(classStudIds, currentTerm || 'Term 1');

    // Performance Average
    const marksSum = classGrades.reduce((acc, g) => acc + ((g.assignments + g.midterm + g.finalExam) / 3), 0);
    const avgGrade = classGrades.length > 0 ? Math.round(marksSum / classGrades.length) : 0;

    // Assigned Teacher
    const tchr = schoolTeaches.find(t => t.assignedClass === clsName);

    return {
      name: clsName,
      studentCount: classStuds.length,
      avgGrade,
      attendanceRate: attRate,
      teacherName: tchr ? tchr.name : 'Unassigned',
      subject: tchr ? tchr.assignedSubject : 'N/A'
    };
  });

  const handleRegisterTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tName.trim() || !tEmail.trim() || !tClass.trim() || !tSubject.trim()) return;

    onRegisterTeacher({
      name: tName,
      email: tEmail,
      department: tDept,
      assignedClass: tClass,
      assignedSubject: tSubject
    });

    setTName('');
    setTEmail('');
    setTClass('Creche');
    setTSubject('Language and Literacy (English & Ghanaian Language)');
    setIsRegisteringTeacher(false);
  };

  const handleExportClassesCSV = () => {
    const csvData = classAnalytics.map(c => ({
      name: c.name,
      teacherName: c.teacherName,
      subject: c.subject,
      studentCount: c.studentCount,
      avgGrade: `${c.avgGrade}%`,
      attendanceRate: `${c.attendanceRate}%`
    }));

    exportToCSV(csvData, {
      name: 'Class Name',
      teacherName: 'Class Teacher',
      subject: 'Assigned Subject',
      studentCount: 'Total Enrolled',
      avgGrade: 'Average Performance Grade',
      attendanceRate: 'Average Attendance Rate'
    }, `${school.name}_Class_Oversight_Report`);
  };

  const handleExportTeachersCSV = () => {
    const csvData = schoolTeaches.map(t => ({
      name: t.name,
      email: t.email,
      department: t.department,
      assignedClass: t.assignedClass,
      assignedSubject: t.assignedSubject
    }));

    exportToCSV(csvData, {
      name: 'Full Name',
      email: 'Email Address',
      department: 'Department',
      assignedClass: 'Assigned Class',
      assignedSubject: 'Assigned Subject'
    }, `${school.name}_Faculty_Roster`);
  };

  const getLogoColorAccent = (color: string) => {
    switch (color) {
      case 'indigo': return 'from-indigo-600 to-indigo-800 text-indigo-600 border-indigo-200 bg-indigo-50/50';
      case 'emerald': return 'from-emerald-600 to-emerald-800 text-emerald-600 border-emerald-200 bg-emerald-50/50';
      case 'rose': return 'from-rose-600 to-rose-800 text-rose-600 border-rose-200 bg-rose-50/50';
      case 'blue': return 'from-blue-600 to-blue-800 text-blue-600 border-blue-200 bg-blue-50/50';
      case 'amber': return 'from-amber-500 to-amber-700 text-amber-600 border-amber-200 bg-amber-50/50';
      default: return 'from-violet-600 to-violet-800 text-violet-600 border-violet-200 bg-violet-50/50';
    }
  };

  const accentColor = getLogoColorAccent(school.logoColor);

  return (
    <div id="school-dashboard" className="space-y-8 animate-fade-in">
      {/* Header and Back Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <button
            id="btn-back-to-admin"
            onClick={onBackToAdmin}
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg shadow-2xs transition-all"
            title="Return to System Oversight"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center gap-1 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${isAdminOversight ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-700'}`}>
                {isAdminOversight ? 'Admin Oversight Mode' : 'Management Portal'}
              </span>
              <span className="text-xs text-slate-400">Founded {school.foundedYear}</span>
            </div>
            <h2 id="school-title" className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2 mt-0.5">
              <span className={`w-3.5 h-3.5 rounded-full bg-gradient-to-tr ${accentColor.split(' ')[0]} ${accentColor.split(' ')[1]}`}></span>
              {school.name}
            </h2>
            <p className="text-slate-500 text-sm">{school.location} &bull; {school.departments.length} Authorized Departments</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex bg-slate-100/80 p-1 rounded-xl border border-slate-200/50 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'overview' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-700'}`}
          >
            School Overview
          </button>
          <button
            onClick={() => setActiveTab('teachers')}
            className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'teachers' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Class Teachers ({schoolTeaches.length})
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'analytics' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Analytics Report
          </button>
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-8 animate-fade-in">
          {/* Key Metric Blocks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-xs flex items-center gap-4">
              <div className="p-3 rounded-lg bg-indigo-50 text-indigo-600">
                <Users size={20} />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Class Teachers</span>
                <span className="text-xl font-bold text-slate-800">{schoolTeaches.length}</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-xs flex items-center gap-4">
              <div className="p-3 rounded-lg bg-teal-50 text-teal-600">
                <GraduationCap size={20} />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Enrolled Students</span>
                <span className="text-xl font-bold text-slate-800">{schoolStuds.length}</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-xs flex items-center gap-4">
              <div className="p-3 rounded-lg bg-rose-50 text-rose-600">
                <BookOpenCheck size={20} />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">School Avg Marks</span>
                <span className="text-xl font-bold text-slate-800">{schoolAvgGrade}%</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-xs flex items-center gap-4">
              <div className="p-3 rounded-lg bg-emerald-50 text-emerald-600">
                <Calendar size={20} />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Attendance Rate</span>
                <span className="text-xl font-bold text-slate-800">{schoolAttRate}%</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Quick class list tracker */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 lg:col-span-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                  <Landmark className="text-indigo-600" size={18} />
                  Active Registered Classes
                </h3>
                <div className="flex gap-2">
                  <button
                    onClick={handleExportClassesCSV}
                    className="text-slate-600 hover:text-indigo-600 text-xs font-bold flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 hover:border-slate-300 rounded-lg bg-white transition-all shadow-3xs uppercase tracking-wider"
                  >
                    <Download size={13} /> Export CSV
                  </button>
                  <button
                    onClick={() => setActiveTab('analytics')}
                    className="text-indigo-600 hover:text-indigo-700 text-xs font-bold flex items-center gap-1 px-2.5 py-1.5 border border-indigo-100 hover:border-indigo-200 rounded-lg bg-indigo-50/50 transition-all uppercase tracking-wider"
                  >
                    <PieChart size={13} /> Analytics
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-wider font-semibold">
                      <th className="py-2.5">Class ID</th>
                      <th className="py-2.5">Assigned Class Teacher</th>
                      <th className="py-2.5 text-center">Students</th>
                      <th className="py-2.5 text-center">Avg Score</th>
                      <th className="py-2.5 text-center">Attendance</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-slate-600 font-medium">
                    {classAnalytics.map(cls => {
                      const associatedTeacher = schoolTeaches.find(t => t.assignedClass === cls.name);
                      return (
                        <tr key={cls.name} className="hover:bg-slate-50/50">
                          <td className="py-3 font-bold text-slate-800">{cls.name}</td>
                          <td className="py-3">
                            <div>
                              <span className="block text-slate-700 font-semibold">{cls.teacherName}</span>
                              <span className="text-[10px] text-slate-400">{cls.subject}</span>
                            </div>
                          </td>
                          <td className="py-3 text-center text-slate-800">{cls.studentCount}</td>
                          <td className="py-3 text-center">
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-bold rounded">
                              {cls.avgGrade}%
                            </span>
                          </td>
                          <td className="py-3 text-center">
                            <span className={`px-2 py-0.5 rounded font-bold ${cls.attendanceRate >= 90 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                              {cls.attendanceRate}%
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <button
                              onClick={() => {
                                if (associatedTeacher) {
                                  onSelectRole('teacher', associatedTeacher.id);
                                } else {
                                  alert("No teacher registered under this class. Please register a teacher first.");
                                }
                              }}
                              className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-100 hover:border-indigo-200 text-[11px] font-bold rounded-lg transition-all"
                            >
                              Open Gradebook
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Departments directory linked to course materials and message board */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <BookOpen className="text-indigo-600" size={18} />
                Departments Hub
              </h3>
              <p className="text-xs text-slate-500">Select an authorized department directory to collaborate with faculty, view courses, and upload lecture syllabus.</p>

              <div className="space-y-2.5">
                {school.departments.map(dept => {
                  const deptMaterials = grades.length; // symbolic, lets count materials
                  return (
                    <button
                      key={dept}
                      onClick={() => onSelectRole('collaboration', undefined, dept)}
                      className="w-full p-3 text-left border border-slate-150 hover:border-indigo-200 hover:bg-indigo-50/20 rounded-xl transition-all flex items-center justify-between group"
                    >
                      <div>
                        <span className="block font-semibold text-slate-700 group-hover:text-indigo-600 text-xs">{dept} Directory</span>
                        <span className="text-[10px] text-slate-400 font-medium">Faculty discussions & Syllabus</span>
                      </div>
                      <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded group-hover:bg-indigo-100 transition-all">
                        Open
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CLASS TEACHERS TAB */}
      {activeTab === 'teachers' && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-800 text-base md:text-lg">Registered Faculty & Class Teachers</h3>
              <p className="text-slate-500 text-xs">Assign qualified teachers to departments and classes to grant them gradebook entry privileges.</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleExportTeachersCSV}
                className="px-3.5 py-2 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50 font-bold text-xs rounded-lg flex items-center gap-1.5 transition-colors uppercase tracking-wider cursor-pointer shadow-3xs"
              >
                <Download size={13} />
                Export CSV
              </button>
              <button
                id="btn-add-teacher"
                onClick={() => setIsRegisteringTeacher(!isRegisteringTeacher)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg transition-all uppercase tracking-wider shadow-3xs"
              >
                <Plus size={14} />
                Register New Teacher
              </button>
            </div>
          </div>

          {/* Register Teacher Form Box */}
          {isRegisteringTeacher && (
            <div id="register-teacher-form" className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
              <h4 className="font-semibold text-xs uppercase tracking-wider text-slate-600">Register Faculty Member Form</h4>
              <form onSubmit={handleRegisterTeacher} className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="md:col-span-1">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mrs. Sarah Jenkins"
                    value={tName}
                    onChange={e => setTName(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                  />
                </div>

                <div className="md:col-span-1">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. s.jenkins@school.edu"
                    value={tEmail}
                    onChange={e => setTEmail(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                  />
                </div>

                <div className="md:col-span-1">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Department</label>
                  <select
                    value={tDept}
                    onChange={e => setTDept(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                  >
                    {school.departments.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-1">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Assign Class / Primary Subject</label>
                  <div className="flex flex-col gap-1.5">
                    <select
                      value={tClass}
                      onChange={e => {
                        const newClass = e.target.value;
                        setTClass(newClass);
                        const subjects = getSubjectsForClass(newClass);
                        if (subjects.length > 0) {
                          setTSubject(subjects[0]);
                        }
                        const level = CURRICULUM_CLASSES.find(c => c.name === newClass)?.level || 'Early Years';
                        setTDept(level === 'Early Years' ? 'Early Years' : level === 'Lower Primary' ? 'Lower Primary' : level === 'Upper Primary' ? 'Upper Primary' : 'Junior High');
                      }}
                      className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                    >
                      {CURRICULUM_CLASSES.map(c => (
                        <option key={c.name} value={c.name}>{c.name} ({c.level})</option>
                      ))}
                    </select>
                    <select
                      value={tSubject}
                      onChange={e => setTSubject(e.target.value)}
                      className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                    >
                      {getSubjectsForClass(tClass).map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="md:col-span-1 flex items-end">
                  <button
                    type="submit"
                    className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg transition-all"
                  >
                    Register Faculty
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Teachers list table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="p-4">Teacher Name</th>
                  <th className="p-4">Department</th>
                  <th className="p-4">Assigned Class</th>
                  <th className="p-4">Assigned Subject</th>
                  <th className="p-4 text-right">Actions / Gradebook Privilege</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600 font-medium">
                {schoolTeaches.map(t => (
                  <tr key={t.id} className="hover:bg-slate-50/50">
                    <td className="p-4">
                      <div>
                        <span className="block font-bold text-slate-800 text-sm">{t.name}</span>
                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Mail size={10} /> {t.email}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 bg-slate-50 text-slate-600 border border-slate-100 rounded-full font-semibold">
                        {t.department}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-slate-700">{t.assignedClass}</td>
                    <td className="p-4 font-bold text-indigo-600">{t.assignedSubject}</td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => {
                            const action = () => onDeleteTeacher(t.id);
                            if (showConfirm) {
                              showConfirm(
                                `Are you sure you want to completely remove ${t.name} from the school faculty?`,
                                action,
                                "Remove Teacher"
                              );
                            } else {
                              action();
                            }
                          }}
                          className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Remove Teacher"
                        >
                          <Trash2 size={14} />
                        </button>
                        <button
                          onClick={() => onSelectRole('teacher', t.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 text-indigo-600 font-bold text-xs rounded-lg transition-all uppercase tracking-tight"
                        >
                          <BookOpenCheck size={12} />
                          Gradebook
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ANALYTICS TAB */}
      {activeTab === 'analytics' && (
        <div className="space-y-8 animate-fade-in">
          <div>
            <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
              <BarChart2 className="text-indigo-600" size={20} />
              Class Analytics & Attendance Breakdown
            </h3>
            <p className="text-slate-500 text-xs">A comprehensive dashboard report detailing relative performance indices, attendance marks, and grading standards.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Class Grade Comparative Chart */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">Class Performance Index (%)</h4>
              <div className="space-y-4 pt-2">
                {classAnalytics.map(cls => (
                  <div key={cls.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-700">{cls.name} &bull; <span className="text-[10px] text-slate-400">{cls.subject}</span></span>
                      <span className="text-indigo-600 font-bold">{cls.avgGrade}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                        style={{ width: `${cls.avgGrade}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Attendance Comparison Chart */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">Class Attendance Index (%)</h4>
              <div className="space-y-4 pt-2">
                {classAnalytics.map(cls => (
                  <div key={cls.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-700">{cls.name} &bull; <span className="text-[10px] text-slate-400">{cls.teacherName}</span></span>
                      <span className="text-emerald-600 font-bold">{cls.attendanceRate}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${cls.attendanceRate}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Detailed Grade Distribution Grid */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">Grade distribution standards</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100/50">
                <span className="text-2xl font-black text-indigo-600">
                  {schoolGrades.filter(g => ((g.assignments + g.midterm + g.finalExam) / 3) >= 90).length}
                </span>
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Grade A (90-100)</span>
              </div>

              <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-100/50">
                <span className="text-2xl font-black text-blue-600">
                  {schoolGrades.filter(g => {
                    const avg = ((g.assignments + g.midterm + g.finalExam) / 3);
                    return avg >= 80 && avg < 90;
                  }).length}
                </span>
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Grade B (80-89)</span>
              </div>

              <div className="p-4 bg-amber-50/50 rounded-xl border border-amber-100/50">
                <span className="text-2xl font-black text-amber-600">
                  {schoolGrades.filter(g => {
                    const avg = ((g.assignments + g.midterm + g.finalExam) / 3);
                    return avg >= 70 && avg < 80;
                  }).length}
                </span>
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Grade C (70-79)</span>
              </div>

              <div className="p-4 bg-rose-50/50 rounded-xl border border-rose-100/50">
                <span className="text-2xl font-black text-rose-600">
                  {schoolGrades.filter(g => ((g.assignments + g.midterm + g.finalExam) / 3) < 70).length}
                </span>
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Passable / Rem (Below 70)</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
