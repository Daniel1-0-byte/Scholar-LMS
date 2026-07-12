import React, { useState } from 'react';
import { School, Teacher, Student, GradeRecord, AttendanceRecord, ManagementMember } from '../types';
import { 
  Plus, 
  School as SchoolIcon, 
  MapPin, 
  Users, 
  Calendar, 
  TrendingUp, 
  UserCheck, 
  ShieldAlert, 
  ChevronRight, 
  BarChart3, 
  Trash2, 
  Download, 
  ShieldCheck, 
  Mail, 
  Info,
  Sliders,
  Sparkles
} from 'lucide-react';
import { exportToCSV } from '../utils/csv';

interface AdminPanelProps {
  schools: School[];
  teachers: Teacher[];
  students: Student[];
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
  managementMembers: ManagementMember[];
  onRegisterSchool: (newSchool: Omit<School, 'id'>) => void;
  onDeleteSchool: (schoolId: string) => void;
  onRegisterManagementMember: (newMember: Omit<ManagementMember, 'id'>) => void;
  onDeleteManagementMember: (id: string) => void;
  onSelectSchool: (schoolId: string) => void;
  showConfirm?: (message: string, onConfirm: () => void, title?: string) => void;
}

export default function AdminPanel({
  schools,
  teachers,
  students,
  grades,
  attendance,
  managementMembers,
  onRegisterSchool,
  onDeleteSchool,
  onRegisterManagementMember,
  onDeleteManagementMember,
  onSelectSchool,
  showConfirm
}: AdminPanelProps) {
  // Tabs: 'schools' | 'management'
  const [activeSubTab, setActiveSubTab] = useState<'schools' | 'management'>('schools');

  // School Form states
  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [logoColor, setLogoColor] = useState('indigo');
  const [selectedDepts, setSelectedDepts] = useState<string[]>(['Mathematics', 'Science']);
  const [foundedYear, setFoundedYear] = useState('2026');

  // Management Form states
  const [isRegisteringManager, setIsRegisteringManager] = useState(false);
  const [managerName, setManagerName] = useState('');
  const [managerEmail, setManagerEmail] = useState('');
  const [managerRole, setManagerRole] = useState('Principal');
  const [managerSchoolId, setManagerSchoolId] = useState(schools[0]?.id || '');

  const availableDepts = ['Mathematics', 'Science', 'Humanities', 'Languages', 'Arts', 'Physical Education'];

  // Handle registering a new school
  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !location.trim()) return;

    onRegisterSchool({
      name,
      location,
      logoColor,
      departments: selectedDepts,
      foundedYear: parseInt(foundedYear) || 2026,
    });

    // Reset Form
    setName('');
    setLocation('');
    setLogoColor('indigo');
    setSelectedDepts(['Mathematics', 'Science']);
    setFoundedYear('2026');
    setIsRegistering(false);
  };

  // Handle registering a new management member
  const handleRegisterManager = (e: React.FormEvent) => {
    e.preventDefault();
    const activeSchoolId = managerSchoolId || schools[0]?.id;
    if (!managerName.trim() || !managerEmail.trim() || !activeSchoolId) {
      alert("Please ensure school, name and email are provided.");
      return;
    }

    onRegisterManagementMember({
      schoolId: activeSchoolId,
      name: managerName,
      email: managerEmail,
      role: managerRole
    });

    // Reset Form
    setManagerName('');
    setManagerEmail('');
    setManagerRole('Principal');
    setIsRegisteringManager(false);
  };

  const toggleDept = (dept: string) => {
    if (selectedDepts.includes(dept)) {
      if (selectedDepts.length > 1) {
        setSelectedDepts(selectedDepts.filter(d => d !== dept));
      }
    } else {
      setSelectedDepts([...selectedDepts, dept]);
    }
  };

  // ─── CSV EXPORT METHODS ───────────────────────────────────────────────────
  const handleExportSchoolsCSV = () => {
    const csvData = schoolStats.map(s => ({
      name: s.name,
      location: s.location,
      foundedYear: s.foundedYear,
      departments: s.departments.join(' | '),
      teachersCount: s.teacherCount,
      studentsCount: s.studentCount,
      avgGrade: `${s.avgGrade}%`,
      attendanceRate: `${s.attendanceRate}%`
    }));

    exportToCSV(csvData, {
      name: 'School Name',
      location: 'Location',
      foundedYear: 'Founded Year',
      departments: 'Authorized Departments',
      teachersCount: 'Total Teachers',
      studentsCount: 'Total Students',
      avgGrade: 'Average Performance Grade',
      attendanceRate: 'Average Attendance Rate'
    }, 'ScholarSuite_School_Comparison');
  };

  const handleExportManagementCSV = () => {
    const csvData = managementMembers.map(m => {
      const schoolName = schools.find(s => s.id === m.schoolId)?.name || 'N/A';
      return {
        name: m.name,
        email: m.email,
        role: m.role,
        schoolName: schoolName
      };
    });

    exportToCSV(csvData, {
      name: 'Full Name',
      email: 'Email Address',
      role: 'Management Role',
      schoolName: 'Associated Institution'
    }, 'ScholarSuite_Management_Directory');
  };

  // ─── CALCULATE SYSTEM-WIDE OVERSIGHT STATS ──────────────────────────────────
  const totalSchools = schools.length;
  const totalTeachers = teachers.length;
  const totalStudents = students.length;

  // Global Average Grade
  const totalMarks = grades.reduce((acc, g) => acc + ((g.assignments + g.midterm + g.finalExam) / 3), 0);
  const globalAvgGrade = grades.length > 0 ? Math.round(totalMarks / grades.length) : 0;

  // Global Attendance Rate
  const totalAttDays = attendance.length;
  const presentDays = attendance.filter(a => a.status === 'present' || a.status === 'late').length;
  const globalAttRate = totalAttDays > 0 ? Math.round((presentDays / totalAttDays) * 100) : 0;

  // Calculate stats per school for comparison table
  const schoolStats = schools.map(school => {
    const schoolTeaches = teachers.filter(t => t.schoolId === school.id);
    const schoolStuds = students.filter(s => s.schoolId === school.id);
    const schoolStudIds = schoolStuds.map(s => s.id);
    const schoolGrades = grades.filter(g => schoolStudIds.includes(g.studentId));
    const schoolAtt = attendance.filter(a => schoolStudIds.includes(a.studentId));

    // Performance
    const sMarksSum = schoolGrades.reduce((acc, g) => acc + ((g.assignments + g.midterm + g.finalExam) / 3), 0);
    const sAvgGrade = schoolGrades.length > 0 ? Math.round(sMarksSum / schoolGrades.length) : 0;

    // Attendance
    const sAttTotal = schoolAtt.length;
    const sAttPresent = schoolAtt.filter(a => a.status === 'present' || a.status === 'late').length;
    const sAttRate = sAttTotal > 0 ? Math.round((sAttPresent / sAttTotal) * 100) : 0;

    return {
      ...school,
      teacherCount: schoolTeaches.length,
      studentCount: schoolStuds.length,
      avgGrade: sAvgGrade,
      attendanceRate: sAttRate,
    };
  });

  return (
    <div id="admin-panel" className="space-y-6 animate-fade-in font-sans">
      
      {/* Upper Grid Overview */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h2 id="admin-panel-title" className="text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight">System Oversight Dashboard</h2>
          <p className="text-slate-500 text-xs md:text-sm mt-0.5">Super Admin coordination node. Oversee registered institutions, deploy board-level management members, and evaluate benchmarks.</p>
        </div>
        
        {/* Toggle Switch */}
        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 self-start md:self-center">
          <button
            onClick={() => setActiveSubTab('schools')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeSubTab === 'schools'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Institutions ({schools.length})
          </button>
          <button
            onClick={() => {
              setActiveSubTab('management');
              if (schools.length > 0 && !managerSchoolId) {
                setManagerSchoolId(schools[0].id);
              }
            }}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeSubTab === 'management'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Management Directory ({managementMembers.length})
          </button>
        </div>
      </div>

      {/* KPI Stats Row (Responsive grid) */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div id="kpi-schools" className="bg-white p-4 rounded-xl border border-slate-200/60 shadow-xs flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
            <SchoolIcon size={18} />
          </div>
          <div>
            <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Schools</span>
            <span className="text-lg font-black text-slate-800">{totalSchools}</span>
          </div>
        </div>

        <div id="kpi-teachers" className="bg-white p-4 rounded-xl border border-slate-200/60 shadow-xs flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600 shrink-0">
            <Users size={18} />
          </div>
          <div>
            <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Faculty Seats</span>
            <span className="text-lg font-black text-slate-800">{totalTeachers}</span>
          </div>
        </div>

        <div id="kpi-students" className="bg-white p-4 rounded-xl border border-slate-200/60 shadow-xs flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-amber-50 text-amber-600 shrink-0">
            <Users size={18} />
          </div>
          <div>
            <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Enrolled</span>
            <span className="text-lg font-black text-slate-800">{totalStudents}</span>
          </div>
        </div>

        <div id="kpi-grades" className="bg-white p-4 rounded-xl border border-slate-200/60 shadow-xs flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-rose-50 text-rose-600 shrink-0">
            <TrendingUp size={18} />
          </div>
          <div>
            <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Avg Grade</span>
            <span className="text-lg font-black text-slate-800">{globalAvgGrade}%</span>
          </div>
        </div>

        <div id="kpi-attendance" className="bg-white p-4 rounded-xl border border-slate-200/60 shadow-xs flex items-center gap-3 col-span-2 md:col-span-1">
          <div className="p-2.5 rounded-lg bg-sky-50 text-sky-600 shrink-0">
            <UserCheck size={18} />
          </div>
          <div>
            <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Attendance Rate</span>
            <span className="text-lg font-black text-slate-800">{globalAttRate}%</span>
          </div>
        </div>
      </div>

      {/* VIEWPORT 1: SCHOOLS VIEW */}
      {activeSubTab === 'schools' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
            <div className="flex items-center gap-2">
              <BarChart3 className="text-indigo-600 shrink-0" size={18} />
              <h3 className="font-bold text-slate-800 text-sm md:text-base">Registered Academic Hubs</h3>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={handleExportSchoolsCSV}
                className="px-3.5 py-1.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors uppercase tracking-wider cursor-pointer shadow-2xs"
                title="Export institutions comparison spreadsheet"
              >
                <Download size={14} />
                Export CSV
              </button>
              
              <button
                onClick={() => setIsRegistering(!isRegistering)}
                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all uppercase tracking-wider shadow-2xs"
              >
                <Plus size={14} />
                Add School
              </button>
            </div>
          </div>

          {/* Slide-out or Drop-down Register School Form */}
          {isRegistering && (
            <div id="register-school-form" className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4 animate-slide-up">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <SchoolIcon className="text-indigo-600 animate-pulse" size={16} />
                  Provision School Node
                </h3>
                <button
                  onClick={() => setIsRegistering(false)}
                  className="text-slate-400 hover:text-slate-600 text-xs font-bold uppercase"
                >
                  Close
                </button>
              </div>

              <form onSubmit={handleRegister} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">School Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Pinecrest Academy"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-800 text-xs font-semibold focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Location Address</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Seattle, WA"
                      value={location}
                      onChange={e => setLocation(e.target.value)}
                      className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-800 text-xs font-semibold focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Founded Year</label>
                      <input
                        type="number"
                        placeholder="e.g. 2026"
                        value={foundedYear}
                        onChange={e => setFoundedYear(e.target.value)}
                        className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-800 text-xs font-semibold focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Theme Accent</label>
                      <div className="flex gap-1.5 py-1">
                        {['indigo', 'emerald', 'rose', 'blue', 'amber', 'violet'].map(color => (
                          <button
                            key={color}
                            type="button"
                            onClick={() => setLogoColor(color)}
                            className={`w-5 h-5 rounded-full border-2 transition-all ${
                              logoColor === color ? 'border-slate-800 scale-110' : 'border-transparent hover:scale-105'
                            }`}
                            style={{
                              backgroundColor:
                                color === 'indigo' ? '#4f46e5' :
                                color === 'emerald' ? '#10b981' :
                                color === 'rose' ? '#f43f5e' :
                                color === 'blue' ? '#3b82f6' :
                                color === 'amber' ? '#f59e0b' : '#8b5cf6'
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 flex flex-col justify-between">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Authorized Departments (Min 1)</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {availableDepts.map(dept => {
                        const active = selectedDepts.includes(dept);
                        return (
                          <button
                            key={dept}
                            type="button"
                            onClick={() => toggleDept(dept)}
                            className={`px-2 py-1 text-center text-[10px] rounded border transition-all ${
                              active
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-200 font-bold'
                                : 'bg-slate-50 text-slate-600 border-slate-100 hover:bg-slate-100'
                            }`}
                          >
                            {dept}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg uppercase tracking-wider transition-all cursor-pointer"
                    >
                      Deploy Institution Profile
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* Grid of Registered Schools */}
          {schools.length === 0 ? (
            <div className="text-center p-12 bg-white rounded-2xl border border-slate-200 space-y-3">
              <SchoolIcon className="mx-auto text-slate-300" size={42} />
              <p className="text-sm font-bold text-slate-700">No active schools registered yet.</p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                As a system administrator, please use the "Add School" panel to instantiate your first academic workspace.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {schoolStats.map(school => {
                const colorMap: Record<string, string> = {
                  indigo: 'bg-indigo-600 border-indigo-100',
                  emerald: 'bg-emerald-600 border-emerald-100',
                  rose: 'bg-rose-600 border-rose-100',
                  blue: 'bg-blue-600 border-blue-100',
                  amber: 'bg-amber-500 border-amber-100',
                  violet: 'bg-violet-600 border-violet-100',
                };
                const colorClass = colorMap[school.logoColor] || colorMap.indigo;

                return (
                  <div
                    key={school.id}
                    id={`school-card-${school.id}`}
                    className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl overflow-hidden hover:shadow-xs transition-all flex flex-col justify-between"
                  >
                    {/* Top colored stripe */}
                    <div className={`h-1.5 ${colorClass.split(' ')[0]}`}></div>

                    <div className="p-4 flex-1 space-y-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm md:text-base leading-tight">{school.name}</h4>
                          <span className="inline-flex items-center gap-1 text-slate-400 text-[10px] font-bold mt-1 uppercase tracking-wide">
                            <MapPin size={10} /> {school.location}
                          </span>
                        </div>
                        <div className={`p-1.5 rounded-lg text-white ${colorClass.split(' ')[0]}`}>
                          <SchoolIcon size={14} />
                        </div>
                      </div>

                      {/* Department Tags list */}
                      <div className="flex flex-wrap gap-1">
                        {school.departments.map(dept => (
                          <span key={dept} className="px-1.5 py-0.5 bg-slate-50 text-slate-500 border border-slate-100 rounded text-[9px] font-bold">
                            {dept}
                          </span>
                        ))}
                      </div>

                      {/* Small Quick Stats Table */}
                      <div className="grid grid-cols-2 gap-2 text-[10px]">
                        <div className="bg-slate-50 p-2 rounded-lg">
                          <span className="block text-slate-400 uppercase font-bold text-[8px]">Fac / Students</span>
                          <span className="font-bold text-slate-700 block mt-0.5">{school.teacherCount} T / {school.studentCount} S</span>
                        </div>
                        <div className="bg-slate-50 p-2 rounded-lg">
                          <span className="block text-slate-400 uppercase font-bold text-[8px]">Founded</span>
                          <span className="font-bold text-slate-700 block mt-0.5">{school.foundedYear}</span>
                        </div>
                        <div className="bg-slate-50 p-2 rounded-lg">
                          <span className="block text-slate-400 uppercase font-bold text-[8px]">Perf Index</span>
                          <span className="font-bold text-slate-700 block mt-0.5">{school.avgGrade || 'N/A'}%</span>
                        </div>
                        <div className="bg-slate-50 p-2 rounded-lg">
                          <span className="block text-slate-400 uppercase font-bold text-[8px]">Attendance</span>
                          <span className="font-bold text-emerald-600 block mt-0.5">{school.attendanceRate || 'N/A'}%</span>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Action strip */}
                    <div className="p-3 bg-slate-50 border-t border-slate-150 flex items-center justify-between gap-2">
                      <button
                        onClick={() => {
                          const action = () => onDeleteSchool(school.id);
                          if (showConfirm) {
                            showConfirm(
                              `CRITICAL: Are you sure you want to completely remove ${school.name}? This will delete all associated teacher profiles, student folders, and attendance records. This action cannot be undone.`,
                              action,
                              "Delete Institution"
                            );
                          } else {
                            action();
                          }
                        }}
                        className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete entire academic institution"
                      >
                        <Trash2 size={14} />
                      </button>

                      <button
                        onClick={() => onSelectSchool(school.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-200 hover:border-slate-300 text-indigo-600 hover:text-indigo-700 font-bold text-[10px] rounded-lg transition-all shadow-3xs cursor-pointer uppercase tracking-tight"
                      >
                        Launch Panel
                        <ChevronRight size={10} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEWPORT 2: MANAGEMENT DIRECTORY VIEW */}
      {activeSubTab === 'management' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
            <div className="flex items-center gap-2">
              <ShieldCheck className="text-indigo-600 shrink-0" size={18} />
              <div>
                <h3 className="font-bold text-slate-800 text-sm md:text-base">Institutional Management Members</h3>
                <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Authorised Principals and Vice Presidents who can access local dashboard controls and call guardians.</p>
              </div>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={handleExportManagementCSV}
                className="px-3.5 py-1.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors uppercase tracking-wider cursor-pointer shadow-2xs"
                title="Export management roster spreadsheet"
              >
                <Download size={14} />
                Export CSV
              </button>
              
              <button
                disabled={schools.length === 0}
                onClick={() => setIsRegisteringManager(!isRegisteringManager)}
                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all uppercase tracking-wider shadow-2xs cursor-pointer"
              >
                <Plus size={14} />
                Add Manager
              </button>
            </div>
          </div>

          {/* Register Manager Form */}
          {isRegisteringManager && (
            <div id="register-manager-form" className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4 animate-slide-up">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <ShieldAlert className="text-indigo-600" size={16} />
                  Appoint School Management Member
                </h3>
                <button
                  onClick={() => setIsRegisteringManager(false)}
                  className="text-slate-400 hover:text-slate-600 text-xs font-bold uppercase"
                >
                  Close
                </button>
              </div>

              <form onSubmit={handleRegisterManager} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Select School</label>
                  <select
                    value={managerSchoolId}
                    onChange={e => setManagerSchoolId(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-800 text-xs font-semibold focus:outline-none focus:border-indigo-500 bg-white"
                  >
                    {schools.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Arthur Pendelton"
                    value={managerName}
                    onChange={e => setManagerName(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-800 text-xs font-semibold focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="principal@school.edu"
                    value={managerEmail}
                    onChange={e => setManagerEmail(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-800 text-xs font-semibold focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Role Appellation</label>
                  <div className="flex gap-2">
                    <select
                      value={managerRole}
                      onChange={e => setManagerRole(e.target.value)}
                      className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg text-slate-800 text-xs font-semibold focus:outline-none focus:border-indigo-500 bg-white"
                    >
                      <option value="Principal">Principal</option>
                      <option value="Vice Principal">Vice Principal</option>
                      <option value="Registrar">Registrar</option>
                      <option value="Administrative Secretary">Secretary</option>
                      <option value="Dean of Students">Dean</option>
                    </select>

                    <button
                      type="submit"
                      className="px-4 bg-slate-900 text-white hover:bg-slate-800 rounded-lg font-bold text-xs uppercase"
                    >
                      Confirm
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* Directory roster list */}
          {managementMembers.length === 0 ? (
            <div className="text-center p-12 bg-white rounded-2xl border border-slate-200 space-y-3">
              <ShieldCheck className="mx-auto text-slate-300" size={42} />
              <p className="text-sm font-bold text-slate-700">No school management personnel registered.</p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                Appoint your first manager (Principal or Vice Principal) to associate login credentials with specific institutions.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-3xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 border-b border-slate-150 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                    <tr>
                      <th className="px-6 py-4">Appointed Manager</th>
                      <th className="px-6 py-4">Role Designation</th>
                      <th className="px-6 py-4">Institution Hub</th>
                      <th className="px-6 py-4">Email Contact</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                    {managementMembers.map(member => {
                      const associatedSchool = schools.find(s => s.id === member.schoolId);
                      return (
                        <tr key={member.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-3.5">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 bg-indigo-50 text-indigo-700 rounded-md flex items-center justify-center font-extrabold text-xs">
                                {member.name.charAt(0)}
                              </div>
                              <span className="font-bold text-slate-900">{member.name}</span>
                            </div>
                          </td>
                          <td className="px-6 py-3.5">
                            <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-100 font-bold rounded text-[10px]">
                              {member.role}
                            </span>
                          </td>
                          <td className="px-6 py-3.5">
                            <span className="text-slate-600 font-semibold">
                              {associatedSchool ? associatedSchool.name : 'Unassigned/Removed'}
                            </span>
                          </td>
                          <td className="px-6 py-3.5">
                            <span className="text-slate-500 font-mono flex items-center gap-1.5">
                              <Mail size={12} />
                              {member.email}
                            </span>
                          </td>
                          <td className="px-6 py-3.5 text-right">
                            <button
                              onClick={() => {
                                const action = () => onDeleteManagementMember(member.id);
                                if (showConfirm) {
                                  showConfirm(
                                    `Are you sure you want to remove management credentials for ${member.name}?`,
                                    action,
                                    "Revoke Credentials"
                                  );
                                } else {
                                  action();
                                }
                              }}
                              className="text-rose-600 hover:text-rose-800 hover:underline text-xs font-bold cursor-pointer"
                            >
                              Revoke Access
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Informational Guidance Alert */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 rounded-2xl p-5 text-white shadow-md relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-white/10 rounded-full text-[10px] font-bold tracking-wider uppercase text-indigo-300">
              <Sparkles size={11} />
              Consolidated Audit Report
            </span>
            <h3 className="text-lg font-bold tracking-tight">Multi-Institutional System Performance Indexes</h3>
            <p className="text-indigo-200/80 text-xs max-w-xl">
              School data registers dynamically inside secure sandbox structures. You have super administrative root access. Adding a school instantly updates linked dashboards.
            </p>
          </div>
          <div className="flex gap-4">
            <div className="bg-white/5 border border-white/10 p-3.5 rounded-xl text-center min-w-[90px]">
              <span className="block text-xl font-black text-indigo-300">{schools.length}</span>
              <span className="text-[9px] font-bold text-slate-300 uppercase tracking-wider">Active Hubs</span>
            </div>
            <div className="bg-white/5 border border-white/10 p-3.5 rounded-xl text-center min-w-[90px]">
              <span className="block text-xl font-black text-rose-300">{teachers.length}</span>
              <span className="text-[9px] font-bold text-slate-300 uppercase tracking-wider">Active Faculty</span>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
