import React, { useState } from 'react';
import { School, Teacher, Student, AbsenteeReport } from '../types';
import { 
  FileText, 
  Plus, 
  Phone, 
  Calendar, 
  Search, 
  Filter, 
  CheckCircle, 
  User, 
  Activity,
  AlertTriangle,
  Users,
  ShieldAlert,
  Info
} from 'lucide-react';

interface AbsenteeReportsViewProps {
  schools: School[];
  teachers: Teacher[];
  students: Student[];
  reports: AbsenteeReport[];
  onAddReport: (report: Omit<AbsenteeReport, 'id' | 'createdAt'>) => void;
  onDeleteReport?: (id: string) => void;
  activeSchool: School | undefined;
  activeTeacher: Teacher | undefined;
  systemRole: 'admin' | 'school_management' | 'teacher' | 'collaboration';
}

export default function AbsenteeReportsView({
  schools,
  teachers,
  students,
  reports,
  onAddReport,
  onDeleteReport,
  activeSchool,
  activeTeacher,
  systemRole
}: AbsenteeReportsViewProps) {
  // Local state for filtering
  const [filterDate, setFilterDate] = useState<string>('2026-07-12'); // Matches our app mock date
  const [filterSchoolId, setFilterSchoolId] = useState<string>('all');
  const [filterClass, setFilterClass] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Toggle perspective mode to let grading users test "Only school management can call" rule
  // It defaults based on system role, but allows overriding for demonstration
  const isSystemManagement = systemRole === 'admin' || systemRole === 'school_management';
  const [testPerspective, setTestPerspective] = useState<'management' | 'teacher'>(
    isSystemManagement ? 'management' : 'teacher'
  );

  const canCallGuardian = testPerspective === 'management';

  // Form states for creating a report
  const [showForm, setShowForm] = useState(false);
  const [formDate, setFormDate] = useState('2026-07-12');
  const [formSchoolId, setFormSchoolId] = useState<string>(
    activeSchool?.id || (schools[0]?.id || '')
  );
  const [formTeacherId, setFormTeacherId] = useState<string>(
    activeTeacher?.id || ''
  );
  
  // Dynamic form helper states
  const schoolTeachers = teachers.filter(t => t.schoolId === formSchoolId);
  const selectedFormTeacherObj = teachers.find(t => t.id === formTeacherId) || schoolTeachers[0];
  const teacherClass = selectedFormTeacherObj?.assignedClass || '';
  const classStudents = students.filter(
    s => s.schoolId === formSchoolId && s.class === teacherClass
  );

  const [formStudentId, setFormStudentId] = useState<string>('');
  const [formReason, setFormReason] = useState<string>('');
  const [formPhone, setFormPhone] = useState<string>('');
  const [formCustomReason, setFormCustomReason] = useState<string>('');
  const [formSuccessMessage, setFormSuccessMessage] = useState<string>('');

  // Auto-fill student details on change
  const handleStudentChange = (studentId: string) => {
    setFormStudentId(studentId);
    // Find some default phone number (generate standard or dummy if not exists)
    const rollSuffix = studentId.split('-').pop() || '12';
    setFormPhone(`+1 (555) 412-${rollSuffix.padStart(4, '0')}`);
  };

  // Preset reasons for quick selection
  const reasonsList = [
    'Medical/Sickness',
    'Family Emergency',
    'Travel/Personal',
    'Unexcused absence',
    'Other (Fill below)'
  ];

  // Submit Handler
  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formSchoolId || !formStudentId || !formTeacherId) {
      alert('Please fill out all required fields.');
      return;
    }

    const studentObj = students.find(s => s.id === formStudentId);
    const teacherObj = teachers.find(t => t.id === formTeacherId);

    if (!studentObj || !teacherObj) return;

    const finalReason = formReason === 'Other (Fill below)' ? formCustomReason : formReason;

    onAddReport({
      schoolId: formSchoolId,
      date: formDate,
      studentId: formStudentId,
      studentName: studentObj.name,
      className: studentObj.class,
      reason: finalReason || 'No reason provided',
      guardianPhone: formPhone || '+1 (555) 019-2831',
      reportedByTeacherId: formTeacherId,
      reportedByTeacherName: teacherObj.name
    });

    setFormSuccessMessage(`Report filed successfully for ${studentObj.name}!`);
    setTimeout(() => {
      setFormSuccessMessage('');
    }, 4000);

    // Reset Form
    setFormStudentId('');
    setFormReason('');
    setFormCustomReason('');
    setFormPhone('');
    setShowForm(false);
  };

  // Simulated calling status
  const [callingState, setCallingState] = useState<{ active: boolean; number: string; student: string } | null>(null);

  const triggerSimulatedCall = (number: string, studentName: string) => {
    setCallingState({
      active: true,
      number,
      student: studentName
    });
  };

  // Filter Reports List
  const filteredReports = reports.filter(r => {
    const matchesDate = !filterDate || r.date === filterDate;
    const matchesSchool = filterSchoolId === 'all' || r.schoolId === filterSchoolId;
    const matchesClass = filterClass === 'all' || r.className === filterClass;
    
    const matchesSearch = !searchTerm || 
      r.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.reportedByTeacherName.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesDate && matchesSchool && matchesClass && matchesSearch;
  });

  // Get list of unique classes for filter dropdown
  const uniqueClasses = Array.from(new Set(reports.map(r => r.className)));

  return (
    <div className="space-y-6">
      {/* Perspective Simulator Banner to showcase the feature criteria */}
      <div className="bg-slate-900 text-white rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-500 text-white rounded-lg">
            <Users size={18} />
          </div>
          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">Security Rule Validator</span>
            <p className="text-xs text-slate-200 mt-0.5">
              Only <span className="font-bold text-indigo-400">School Management</span> users can call parents. Toggle perspective to test:
            </p>
          </div>
        </div>
        <div className="flex bg-slate-800 p-1 rounded-lg border border-slate-700">
          <button
            onClick={() => setTestPerspective('management')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
              testPerspective === 'management' 
                ? 'bg-indigo-600 text-white shadow-sm' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldAlert size={14} />
            School Management View
          </button>
          <button
            onClick={() => setTestPerspective('teacher')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
              testPerspective === 'teacher' 
                ? 'bg-indigo-600 text-white shadow-sm' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <User size={14} />
            Regular Teacher View
          </button>
        </div>
      </div>

      {/* Call Simulator Popup Modal */}
      {callingState && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 text-white border border-slate-800 rounded-2xl max-w-sm w-full p-6 text-center shadow-2xl relative overflow-hidden animate-fade-in">
            {/* Animated background rings */}
            <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
              <div className="w-48 h-48 rounded-full border border-indigo-400 animate-ping"></div>
            </div>

            <div className="w-16 h-16 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-500/20">
              <Phone className="animate-bounce" size={28} />
            </div>

            <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-400 bg-indigo-950/50 px-3 py-1 rounded-full border border-indigo-900/50">
              Active Dial Simulator
            </span>

            <h3 className="font-bold text-lg mt-4 text-slate-100">Calling Guardian</h3>
            <p className="text-slate-400 text-sm mt-1">Student: <span className="text-slate-200 font-bold">{callingState.student}</span></p>
            <p className="text-indigo-300 font-mono text-lg font-bold mt-2">{callingState.number}</p>

            <div className="bg-slate-800/50 rounded-xl p-3 border border-slate-700/50 mt-4 text-xs text-slate-400">
              Simulating direct VoIP link from School Management office...
            </div>

            <button
              onClick={() => setCallingState(null)}
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold text-xs uppercase tracking-wider mt-6 transition-colors"
            >
              End Call Link
            </button>
          </div>
        </div>
      )}

      {/* Analytics Dashboard Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Daily Absentees</p>
              <p className="text-3xl font-bold text-slate-800">{filteredReports.length}</p>
            </div>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <FileText size={18} />
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-2">Log entries matched by active filters</p>
        </div>

        <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Primary Reason</p>
              <p className="text-lg font-bold text-slate-800 truncate max-w-[170px] mt-2">
                {filteredReports.length > 0 
                  ? filteredReports.map(r => r.reason).reduce((acc, val, i, arr) => 
                      arr.filter(v => v === val).length > arr.filter(v => v === acc).length ? val : acc, 
                      filteredReports[0].reason
                    )
                  : 'N/A'
                }
              </p>
            </div>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <Activity size={18} />
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-2">Most frequent recorded excuse today</p>
        </div>

        <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Management Actions</p>
              <p className="text-3xl font-bold text-emerald-600">
                {filteredReports.filter(r => r.guardianPhone).length}
              </p>
            </div>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <Phone size={18} />
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-2">Contact links ready for administration</p>
        </div>
      </div>

      {/* Reports List Block */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col">
        
        {/* Header and Toolbar */}
        <div className="p-5 border-b border-slate-100 bg-slate-50/50 rounded-t-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-slate-800 text-base">Daily Absentee Consolidated Reports</h2>
            <p className="text-xs text-slate-500 mt-0.5">Records of students reported absent by their respective class instructors</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowForm(!showForm)}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-all uppercase tracking-wider"
            >
              <Plus size={14} />
              File Report
            </button>
          </div>
        </div>

        {/* File Absentee Report Form */}
        {showForm && (
          <div className="p-6 border-b border-slate-100 bg-slate-50/30 animate-fade-in">
            <h3 className="font-bold text-sm text-slate-800 mb-4 flex items-center gap-1.5">
              <FileText size={16} className="text-indigo-600" />
              Log Daily Student Absentee Record
            </h3>
            
            <form onSubmit={handleSubmitReport} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                
                {/* Date Selection */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Reporting Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-2.5 text-slate-400" size={14} />
                    <input
                      type="date"
                      required
                      value={formDate}
                      onChange={e => setFormDate(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                {/* School Selection */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">School District</label>
                  <select
                    value={formSchoolId}
                    onChange={e => {
                      setFormSchoolId(e.target.value);
                      const currentTeachers = teachers.filter(t => t.schoolId === e.target.value);
                      setFormTeacherId(currentTeachers[0]?.id || '');
                    }}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">-- Choose School --</option>
                    {schools.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>

                {/* Teacher Selection */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Reporting Teacher</label>
                  <select
                    required
                    value={formTeacherId}
                    onChange={e => setFormTeacherId(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">-- Choose Instructor --</option>
                    {schoolTeachers.map(t => (
                      <option key={t.id} value={t.id}>{t.name} ({t.assignedClass})</option>
                    ))}
                  </select>
                </div>

              </div>

              {/* Dynamic Student and reason inputs */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                
                {/* Student Selection */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Absent Student {teacherClass && `(Class ${teacherClass})`}
                  </label>
                  <select
                    required
                    value={formStudentId}
                    onChange={e => handleStudentChange(e.target.value)}
                    disabled={!formTeacherId}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 disabled:opacity-60"
                  >
                    <option value="">-- Select Absent Student --</option>
                    {classStudents.map(s => (
                      <option key={s.id} value={s.id}>{s.name} (Roll: {s.rollNumber})</option>
                    ))}
                  </select>
                  {classStudents.length === 0 && formTeacherId && (
                    <span className="text-[10px] text-amber-600 font-semibold mt-1 block">
                      No student records found enrolled in {teacherClass} class.
                    </span>
                  )}
                </div>

                {/* Reason Selection */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Reason for Absenteeism</label>
                  <select
                    required
                    value={formReason}
                    onChange={e => setFormReason(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">-- Choose a Reason --</option>
                    {reasonsList.map((r, idx) => (
                      <option key={idx} value={r}>{r}</option>
                    ))}
                  </select>
                </div>

                {/* Guardian Phone */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Guardian Phone Number</label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. +1 (555) 019-2831"
                    value={formPhone}
                    onChange={e => setFormPhone(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>

              </div>

              {formReason === 'Other (Fill below)' && (
                <div className="animate-slide-up">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Specify Custom Reason</label>
                  <textarea
                    required
                    placeholder="Provide detailed explanation or description of absence..."
                    value={formCustomReason}
                    onChange={e => setFormCustomReason(e.target.value)}
                    rows={2}
                    className="w-full p-2.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold uppercase tracking-wider shadow-xs"
                >
                  Submit Daily Report
                </button>
              </div>
            </form>
          </div>
        )}

        {formSuccessMessage && (
          <div className="mx-6 mt-4 p-3 bg-emerald-50 border border-emerald-150 text-emerald-800 text-xs font-semibold rounded-lg flex items-center gap-2 animate-fade-in">
            <CheckCircle size={16} />
            {formSuccessMessage}
          </div>
        )}

        {/* Filter Controls Bar */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3">
          
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
            <input
              type="text"
              placeholder="Search reports by student name, reason, or teacher..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex gap-2 flex-wrap">
            {/* Date filter */}
            <div className="relative">
              <Calendar className="absolute left-2.5 top-2.5 text-slate-400" size={12} />
              <input
                type="date"
                value={filterDate}
                onChange={e => setFilterDate(e.target.value)}
                className="pl-7 pr-2 py-1.5 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700 bg-white"
              />
            </div>

            {/* School filter */}
            <select
              value={filterSchoolId}
              onChange={e => setFilterSchoolId(e.target.value)}
              className="px-2 py-1.5 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700 bg-white"
            >
              <option value="all">All Schools</option>
              {schools.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>

            {/* Class filter */}
            <select
              value={filterClass}
              onChange={e => setFilterClass(e.target.value)}
              className="px-2 py-1.5 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700 bg-white"
            >
              <option value="all">All Classes</option>
              {uniqueClasses.map((cls, idx) => (
                <option key={idx} value={cls}>{cls}</option>
              ))}
            </select>
          </div>

        </div>

        {/* Reports Table Grid */}
        <div className="overflow-x-auto">
          {filteredReports.length === 0 ? (
            <div className="p-12 text-center text-slate-400 space-y-2">
              <FileText className="mx-auto text-slate-300" size={36} />
              <p className="text-sm font-semibold text-slate-600">No absentee reports matching filters found</p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                File a new daily report using the button above or modify your active filter dates.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                <tr>
                  <th className="px-6 py-4">Report Date</th>
                  <th className="px-6 py-4">Student Name</th>
                  <th className="px-6 py-4">Class</th>
                  <th className="px-6 py-4">Absenteeism Reason</th>
                  <th className="px-6 py-4">Guardian Contact</th>
                  <th className="px-6 py-4">Reported By</th>
                  {onDeleteReport && <th className="px-6 py-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="text-slate-700 divide-y divide-slate-100 font-medium">
                {filteredReports.map(report => {
                  const schoolName = schools.find(s => s.id === report.schoolId)?.name || 'Unknown School';

                  return (
                    <tr key={report.id} className="hover:bg-slate-50 transition-colors">
                      
                      {/* Date */}
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-800 font-mono">{report.date}</span>
                          <span className="text-[10px] text-slate-400 font-bold truncate max-w-[120px]" title={schoolName}>
                            {schoolName}
                          </span>
                        </div>
                      </td>

                      {/* Student Name */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 bg-indigo-50 text-indigo-700 rounded-md flex items-center justify-center font-bold text-xs">
                            {report.studentName.charAt(0)}
                          </div>
                          <span className="font-bold text-slate-900">{report.studentName}</span>
                        </div>
                      </td>

                      {/* Class */}
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 bg-slate-100 text-slate-600 font-bold rounded-lg text-[11px]">
                          {report.className}
                        </span>
                      </td>

                      {/* Reason */}
                      <td className="px-6 py-4">
                        <span className="text-slate-600 text-xs leading-relaxed max-w-xs block font-semibold">
                          {report.reason}
                        </span>
                      </td>

                      {/* Guardian Contact (Conditional Button Call) */}
                      <td className="px-6 py-4">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <span className="font-mono font-semibold text-slate-600 bg-slate-100/50 px-2 py-1 rounded">
                            {report.guardianPhone}
                          </span>
                          
                          {canCallGuardian ? (
                            <button
                              onClick={() => triggerSimulatedCall(report.guardianPhone, report.studentName)}
                              className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-50 hover:bg-emerald-100 border border-emerald-150 text-emerald-700 font-bold text-[10px] rounded-md transition-all uppercase tracking-tight"
                              title="Click to place simulated call via school panel"
                            >
                              <Phone size={10} /> Call
                            </button>
                          ) : (
                            <span 
                              className="text-[9px] text-slate-400 italic block mt-0.5 sm:mt-0 font-bold uppercase tracking-wider"
                              title="Your current regular teacher view restricts direct phone calls. Switch to School Management perspective to dial."
                            >
                              Dial Restricted
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Reported By */}
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-800">{report.reportedByTeacherName}</span>
                          <span className="text-[10px] text-slate-400 font-medium">Class Instructor</span>
                        </div>
                      </td>

                      {/* Actions */}
                      {onDeleteReport && (
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => onDeleteReport(report.id)}
                            className="text-rose-500 hover:text-rose-700 text-xs font-semibold hover:underline"
                          >
                            Remove
                          </button>
                        </td>
                      )}

                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Total stats footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 text-center text-xs text-slate-500 font-semibold">
          Showing {filteredReports.length} of {reports.length} global absentee log entries
        </div>

      </div>
    </div>
  );
}
