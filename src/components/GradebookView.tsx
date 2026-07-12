import React, { useState } from 'react';
import { Teacher, Student, GradeRecord, AttendanceRecord } from '../types';
import { Save, Calendar, Check, AlertCircle, FileSpreadsheet, Sparkles, Plus, ArrowLeft, Trash2, Download, Award, FileText, Printer, CheckCircle } from 'lucide-react';
import { exportToCSV } from '../utils/csv';
import { getSubjectsForClass, getLevelForClass } from '../utils/curriculum';

interface GradebookViewProps {
  teacher: Teacher;
  students: Student[];
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
  currentTerm?: 'Term 1' | 'Term 2' | 'Term 3';
  onUpdateGrade: (updatedGrade: GradeRecord) => void;
  onUpdateAttendance: (updatedAttendance: AttendanceRecord) => void;
  onAddGradeRecord: (studentId: string, subject: string, assignments: number, midterm: number, finalExam: number, feedback?: string) => void;
  onDeleteStudent: (studentId: string) => void;
  onBackToSchool: () => void;
  showConfirm?: (message: string, onConfirm: () => void, title?: string) => void;
}

export default function GradebookView({
  teacher,
  students,
  grades,
  attendance,
  currentTerm = 'Term 1',
  onUpdateGrade,
  onUpdateAttendance,
  onAddGradeRecord,
  onDeleteStudent,
  onBackToSchool,
  showConfirm
}: GradebookViewProps) {
  const [activeTab, setActiveTab] = useState<'grades' | 'attendance' | 'reports'>('grades');
  const [selectedDate, setSelectedDate] = useState('2026-07-12');

  // Term-based attendance tracking states
  const [attendanceInputs, setAttendanceInputs] = useState<Record<string, { totalDays: number; presentDays: number }>>({});
  const [savedStatus, setSavedStatus] = useState<Record<string, boolean>>({});
  const [bulkTotalDays, setBulkTotalDays] = useState('60');

  const getInitialAttendanceValues = (studentId: string) => {
    const termRecord = attendance.find(a => a.studentId === studentId && a.term === currentTerm);
    if (termRecord) {
      return {
        totalDays: termRecord.totalDays ?? 60,
        presentDays: termRecord.presentDays ?? 58
      };
    }
    const dailyAtts = attendance.filter(a => a.studentId === studentId && !a.term);
    if (dailyAtts.length > 0) {
      const total = dailyAtts.length;
      const present = dailyAtts.filter(a => a.status === 'present' || a.status === 'late').length;
      return { totalDays: total, presentDays: present };
    }
    return { totalDays: 60, presentDays: 58 };
  };

  const handleInputChange = (studentId: string, field: 'totalDays' | 'presentDays', value: number) => {
    setAttendanceInputs(prev => {
      const current = prev[studentId] || getInitialAttendanceValues(studentId);
      return {
        ...prev,
        [studentId]: {
          ...current,
          [field]: value
        }
      };
    });
  };

  const handleConfirmAttendance = (studentId: string) => {
    const inputs = attendanceInputs[studentId] || getInitialAttendanceValues(studentId);
    
    // Ensure presentDays is clamped to totalDays
    const finalPresent = Math.min(inputs.presentDays, inputs.totalDays);
    if (inputs.presentDays > inputs.totalDays) {
      handleInputChange(studentId, 'presentDays', finalPresent);
    }

    const existing = attendance.find(a => a.studentId === studentId && a.term === currentTerm);
    const updatedRecord: AttendanceRecord = {
      id: existing?.id || `att-summary-${studentId}-${currentTerm.replace(/\s+/g, '-')}`,
      studentId,
      class: teacher.assignedClass,
      term: currentTerm,
      totalDays: inputs.totalDays,
      presentDays: finalPresent,
    };

    onUpdateAttendance(updatedRecord);
    setSavedStatus(prev => ({ ...prev, [studentId]: true }));
    setTimeout(() => {
      setSavedStatus(prev => ({ ...prev, [studentId]: false }));
    }, 2000);
  };

  const handleBulkSetTotalDays = () => {
    const daysVal = parseInt(bulkTotalDays) || 0;
    classStudents.forEach(student => {
      handleInputChange(student.id, 'totalDays', daysVal);
    });
  };

  React.useEffect(() => {
    setAttendanceInputs({});
    setSavedStatus({});
  }, [currentTerm]);

  const subjects = getSubjectsForClass(teacher.assignedClass);
  const [selectedSubject, setSelectedSubject] = useState<string>(() => {
    return subjects.includes(teacher.assignedSubject) ? teacher.assignedSubject : (subjects[0] || teacher.assignedSubject);
  });

  // Filter students for this teacher's class
  const classStudents = teacher ? students.filter(s => s.class === teacher.assignedClass) : [];

  const [selectedStudentIdForReport, setSelectedStudentIdForReport] = useState<string>(() => {
    return classStudents[0]?.id || '';
  });

  // Helper to calculate letter grade
  const getLetterGrade = (avg: number) => {
    if (avg >= 90) return { letter: 'A', color: 'text-emerald-600 bg-emerald-50 border-emerald-100' };
    if (avg >= 80) return { letter: 'B', color: 'text-blue-600 bg-blue-50 border-blue-100' };
    if (avg >= 70) return { letter: 'C', color: 'text-amber-600 bg-amber-50 border-amber-100' };
    return { letter: 'D / R', color: 'text-rose-600 bg-rose-50 border-rose-100' };
  };

  // --- ATTENDANCE MAPPER ---
  // Get attendance status for a student on selected date
  const getAttendanceStatus = (studentId: string, date: string) => {
    const rec = attendance.find(a => a.studentId === studentId && a.date === date);
    return rec ? rec.status : 'unmarked';
  };

  const handleSetAttendance = (studentId: string, status: 'present' | 'absent' | 'late') => {
    const existing = attendance.find(a => a.studentId === studentId && a.date === selectedDate);
    if (existing) {
      onUpdateAttendance({
        ...existing,
        status
      });
    } else {
      // Create a temporary record structure that the parent will handle
      onUpdateAttendance({
        id: `temp-att-${studentId}-${selectedDate}`,
        studentId,
        class: teacher.assignedClass,
        date: selectedDate,
        status
      });
    }
  };

  const handleMarkAllPresent = () => {
    classStudents.forEach(student => {
      handleSetAttendance(student.id, 'present');
    });
  };

  // --- GRADE EDITING INLINE STATE ---
  const [editingGradeId, setEditingGradeId] = useState<string | null>(null);
  const [editAssignments, setEditAssignments] = useState(0);
  const [editMidterm, setEditMidterm] = useState(0);
  const [editFinal, setEditFinal] = useState(0);
  const [editFeedback, setEditFeedback] = useState('');

  const startEditing = (g: GradeRecord) => {
    setEditingGradeId(g.id);
    setEditAssignments(g.assignments);
    setEditMidterm(g.midterm);
    setEditFinal(g.finalExam);
    setEditFeedback(g.feedback || '');
  };

  const saveGradeChange = (g: GradeRecord) => {
    // Clamp to 0-100
    const ass = Math.max(0, Math.min(100, editAssignments));
    const mid = Math.max(0, Math.min(100, editMidterm));
    const fin = Math.max(0, Math.min(100, editFinal));

    onUpdateGrade({
      ...g,
      assignments: ass,
      midterm: mid,
      finalExam: fin,
      feedback: editFeedback
    });
    setEditingGradeId(null);
  };

  const handleExportGradesCSV = () => {
    const csvData = classStudents.map(student => {
      const gradeObj = grades.find(g => g.studentId === student.id && g.subject === selectedSubject);
      const assignments = gradeObj ? gradeObj.assignments : 0;
      const midterm = gradeObj ? gradeObj.midterm : 0;
      const finalExam = gradeObj ? gradeObj.finalExam : 0;
      const average = gradeObj ? Math.round((assignments + midterm + finalExam) / 3) : 0;
      const letterGrade = getLetterGrade(average).letter;
      const feedback = gradeObj ? (gradeObj.feedback || '') : 'No entry';

      return {
        name: student.name,
        rollNumber: student.rollNumber,
        assignments: `${assignments}%`,
        midterm: `${midterm}%`,
        finalExam: `${finalExam}%`,
        average: `${average}%`,
        letterGrade,
        feedback
      };
    });

    exportToCSV(csvData, {
      name: 'Student Name',
      rollNumber: 'Roll Number',
      assignments: 'Assignments Score',
      midterm: 'Midterm Exam Score',
      finalExam: 'Final Exam Score',
      average: 'Average Performance Grade',
      letterGrade: 'Letter Grade',
      feedback: 'Remarks / Feedback'
    }, `${teacher.assignedClass}_${selectedSubject}_Grades_Report`);
  };

  const handleExportAttendanceCSV = () => {
    const csvData = classStudents.map(student => {
      const status = getAttendanceStatus(student.id, selectedDate);
      return {
        name: student.name,
        rollNumber: student.rollNumber,
        date: selectedDate,
        status: status.toUpperCase()
      };
    });

    exportToCSV(csvData, {
      name: 'Student Name',
      rollNumber: 'Roll Number',
      date: 'Oversight Date',
      status: 'Attendance Status'
    }, `${teacher.assignedClass}_Attendance_Report_${selectedDate}`);
  };

  return (
    <div id="gradebook-view" className="space-y-6 animate-fade-in">
      {/* Upper header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToSchool}
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg shadow-2xs transition-all"
            title="Back to School Hub"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-400">Class Teacher Workspace</span>
              <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-bold rounded-full">
                Active Session
              </span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight mt-0.5">
              Gradebook: {teacher.assignedClass}
            </h2>
            <p className="text-slate-500 text-xs">
              Instructor: {teacher.name} ({teacher.email}) &bull; Class Level: {getLevelForClass(teacher.assignedClass)}
            </p>
          </div>
        </div>

        {/* Action Toggle Buttons */}
        <div className="flex bg-slate-100/80 p-1 rounded-xl border border-slate-200/50 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('grades')}
            className={`px-4 py-2 rounded-lg transition-all flex items-center gap-1.5 ${activeTab === 'grades' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <FileSpreadsheet size={14} />
            Grades Input Grid
          </button>
          <button
            onClick={() => setActiveTab('attendance')}
            className={`px-4 py-2 rounded-lg transition-all flex items-center gap-1.5 ${activeTab === 'attendance' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <Calendar size={14} />
            Attendance Tracker
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`px-4 py-2 rounded-lg transition-all flex items-center gap-1.5 ${activeTab === 'reports' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <FileText size={14} />
            Student Reports
          </button>
        </div>
      </div>

      {/* NO STUDENTS WARNING */}
      {classStudents.length === 0 && (
        <div className="p-8 text-center bg-amber-50/50 border border-amber-100 rounded-xl space-y-2">
          <AlertCircle className="mx-auto text-amber-500" size={32} />
          <h3 className="font-bold text-slate-800">No Enrolled Students</h3>
          <p className="text-slate-500 text-xs max-w-sm mx-auto">There are currently no students registered under class {teacher.assignedClass}. Please select another class or notify administrators.</p>
        </div>
      )}

      {/* GRADES TAB VIEW */}
      {classStudents.length > 0 && activeTab === 'grades' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="p-4 bg-slate-50/50 border-b border-slate-100 flex items-center justify-between gap-4 flex-wrap text-xs font-semibold text-slate-500">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-700 font-bold">Active Subject:</span>
                <select
                  value={selectedSubject}
                  onChange={e => setSelectedSubject(e.target.value)}
                  className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer"
                >
                  {subjects.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={handleExportGradesCSV}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 font-bold text-[10px] rounded transition-colors shadow-3xs uppercase tracking-wider cursor-pointer"
              >
                <Download size={11} /> Export Grades CSV
              </button>
            </div>
            <span className="flex items-center gap-1 text-indigo-600">
              <Sparkles size={12} /> Double-click row cells or click edit to update assignments, midterm, and exam grades.
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-200 text-[10px]">
                  <th className="p-4">Student & Roll No.</th>
                  <th className="p-4 text-center">Assignments (30%)</th>
                  <th className="p-4 text-center">Midterm Exam (30%)</th>
                  <th className="p-4 text-center">Final Exam (40%)</th>
                  <th className="p-4 text-center">Average Score</th>
                  <th className="p-4 text-center">Calculated Grade</th>
                  <th className="p-4">Instructor Feedback / Remarks</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600 font-medium">
                {classStudents.map(student => {
                  // Find or initialize grades
                  let gradeObj = grades.find(g => g.studentId === student.id && g.subject === selectedSubject);

                  if (!gradeObj) {
                    // Create visual placeholder or render default row with button to register
                    return (
                      <tr key={student.id} className="hover:bg-slate-50/50 bg-slate-50/20">
                        <td className="p-4">
                          <div>
                            <span className="block font-bold text-slate-800 text-sm">{student.name}</span>
                            <span className="text-[10px] text-slate-400">{student.rollNumber}</span>
                          </div>
                        </td>
                        <td colSpan={6} className="p-4 text-center text-slate-400 italic">
                          No grading log found for {selectedSubject}.
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                if (confirm(`Are you sure you want to completely remove student ${student.name} from the school directory? This will clean up all their grades and attendance logs.`)) {
                                  onDeleteStudent(student.id);
                                }
                              }}
                              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Delete Student"
                            >
                              <Trash2 size={14} />
                            </button>
                            <button
                              onClick={() => onAddGradeRecord(student.id, selectedSubject, 80, 80, 80, 'Initial Gradebook Entry')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 text-indigo-600 font-bold text-[11px] rounded-lg transition-all"
                            >
                              <Plus size={12} /> Init Ledger
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  const average = Math.round((gradeObj.assignments + gradeObj.midterm + gradeObj.finalExam) / 3);
                  const letterGrade = getLetterGrade(average);
                  const isEditing = editingGradeId === gradeObj.id;

                  return (
                    <tr key={student.id} className={`hover:bg-slate-50/50 ${isEditing ? 'bg-indigo-50/10' : ''}`}>
                      <td className="p-4">
                        <div>
                          <span className="block font-bold text-slate-800 text-sm">{student.name}</span>
                          <span className="text-[10px] text-slate-400">{student.rollNumber}</span>
                        </div>
                      </td>

                      {/* Assignments Input */}
                      <td className="p-4 text-center">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={editAssignments}
                            onChange={e => setEditAssignments(parseInt(e.target.value) || 0)}
                            className="w-16 px-2 py-1 text-center border border-indigo-300 rounded font-bold text-slate-800"
                          />
                        ) : (
                          <span className="font-mono text-sm font-semibold">{gradeObj.assignments}%</span>
                        )}
                      </td>

                      {/* Midterm Input */}
                      <td className="p-4 text-center">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={editMidterm}
                            onChange={e => setEditMidterm(parseInt(e.target.value) || 0)}
                            className="w-16 px-2 py-1 text-center border border-indigo-300 rounded font-bold text-slate-800"
                          />
                        ) : (
                          <span className="font-mono text-sm font-semibold">{gradeObj.midterm}%</span>
                        )}
                      </td>

                      {/* Final Exam Input */}
                      <td className="p-4 text-center">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={editFinal}
                            onChange={e => setEditFinal(parseInt(e.target.value) || 0)}
                            className="w-16 px-2 py-1 text-center border border-indigo-300 rounded font-bold text-slate-800"
                          />
                        ) : (
                          <span className="font-mono text-sm font-semibold">{gradeObj.finalExam}%</span>
                        )}
                      </td>

                      {/* Computed Average */}
                      <td className="p-4 text-center">
                        <span className="px-2 py-1 bg-slate-100 text-slate-700 font-bold rounded font-mono">
                          {average}%
                        </span>
                      </td>

                      {/* Letter Grade */}
                      <td className="p-4 text-center">
                        <span className={`px-2 py-0.5 border rounded-full font-bold text-[10px] ${letterGrade.color}`}>
                          {letterGrade.letter}
                        </span>
                      </td>

                      {/* Feedback Text Input */}
                      <td className="p-4">
                        {isEditing ? (
                          <input
                            type="text"
                            placeholder="e.g. Needs more homework attention"
                            value={editFeedback}
                            onChange={e => setEditFeedback(e.target.value)}
                            className="w-full px-2 py-1 border border-indigo-300 rounded text-slate-700"
                          />
                        ) : (
                          <span className="text-slate-500 italic max-w-[200px] block truncate" title={gradeObj.feedback}>
                            {gradeObj.feedback || 'None'}
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              const action = () => onDeleteStudent(student.id);
                              if (showConfirm) {
                                showConfirm(
                                  `Are you sure you want to completely remove student ${student.name} from the school directory? This will clean up all their grades and attendance logs.`,
                                  action,
                                  "Remove Student"
                                );
                              } else {
                                action();
                              }
                            }}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete Student"
                          >
                            <Trash2 size={14} />
                          </button>
                          {isEditing ? (
                            <button
                              onClick={() => saveGradeChange(gradeObj)}
                              className="p-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded shadow-sm hover:shadow transition-all inline-flex items-center gap-1 text-[11px] font-bold"
                            >
                              <Save size={12} /> Save
                            </button>
                          ) : (
                            <button
                              onClick={() => startEditing(gradeObj)}
                              className="px-2.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-indigo-600 hover:text-indigo-700 font-bold rounded-md transition-all text-[11px]"
                            >
                              Edit Marks
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ATTENDANCE TAB VIEW */}
      {classStudents.length > 0 && activeTab === 'attendance' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs space-y-5 p-5">
          {/* Header block with selected Term status */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar size={16} className="text-indigo-600" />
                Term Attendance Ledger
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Enter total academic days and days present for each pupil enrolled in <span className="font-semibold text-indigo-600">{teacher.assignedClass}</span> during <span className="font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">{currentTerm}</span>.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">Selected Term:</span>
              <span className="px-3 py-1.5 bg-indigo-50 border border-indigo-150 text-indigo-700 rounded-lg text-xs font-extrabold uppercase tracking-wider">
                {currentTerm}
              </span>
            </div>
          </div>

          {/* Bulk Set Tool */}
          <div className="flex flex-col sm:flex-row items-center gap-3 bg-indigo-50/50 border border-indigo-100/50 rounded-xl p-3 text-xs">
            <span className="font-extrabold text-indigo-800 uppercase tracking-wide flex items-center gap-1">
              <Sparkles size={12} className="text-indigo-600 animate-pulse" />
              Bulk Set Total Days:
            </span>
            <span className="text-slate-600">Total days are usually identical for all students. Quickly set class total:</span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                max="365"
                value={bulkTotalDays}
                onChange={e => setBulkTotalDays(e.target.value)}
                className="w-16 px-2.5 py-1 text-center font-bold bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                onClick={handleBulkSetTotalDays}
                className="px-3.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-lg transition-colors cursor-pointer text-[10px] uppercase tracking-wider shadow-2xs"
              >
                Apply to All
              </button>
            </div>
          </div>

          {/* Student Grid Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-250 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-2 w-1/3">Student Name</th>
                  <th className="py-3 px-2 text-center w-1/5">Total Days ({currentTerm})</th>
                  <th className="py-3 px-2 text-center w-1/5">Days Present</th>
                  <th className="py-3 px-2 text-center w-1/6">Attendance Rate</th>
                  <th className="py-3 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {classStudents.map(student => {
                  const currentVals = attendanceInputs[student.id] || getInitialAttendanceValues(student.id);
                  const isSaved = savedStatus[student.id];
                  const attPercent = currentVals.totalDays > 0 
                    ? Math.round((currentVals.presentDays / currentVals.totalDays) * 100) 
                    : 0;

                  return (
                    <tr key={student.id} className="hover:bg-slate-50/30 transition-all">
                      <td className="py-4 px-2">
                        <div>
                          <span className="block font-bold text-slate-800 text-sm">{student.name}</span>
                          <span className="text-[10px] text-slate-400 uppercase font-mono">{student.rollNumber}</span>
                        </div>
                      </td>

                      <td className="py-4 px-2 text-center">
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            min="0"
                            max="300"
                            value={currentVals.totalDays}
                            onChange={e => handleInputChange(student.id, 'totalDays', Math.max(0, parseInt(e.target.value) || 0))}
                            className="w-20 px-2 py-1.5 text-center font-bold bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10"
                          />
                          <span className="text-[10px] text-slate-400 font-bold hidden sm:inline">Days</span>
                        </div>
                      </td>

                      <td className="py-4 px-2 text-center">
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            min="0"
                            max={currentVals.totalDays}
                            value={currentVals.presentDays}
                            onChange={e => handleInputChange(student.id, 'presentDays', Math.max(0, parseInt(e.target.value) || 0))}
                            className="w-20 px-2 py-1.5 text-center font-bold bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/10"
                          />
                          <span className="text-[10px] text-slate-400 font-bold hidden sm:inline">Days</span>
                        </div>
                      </td>

                      <td className="py-4 px-2 text-center">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black tracking-wide border ${
                          attPercent >= 90 ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                          attPercent >= 75 ? 'bg-blue-50 text-blue-700 border-blue-100' :
                          attPercent >= 50 ? 'bg-amber-50 text-amber-700 border-amber-100' : 'bg-rose-50 text-rose-700 border-rose-100'
                        }`}>
                          {attPercent}%
                        </span>
                      </td>

                      <td className="py-4 px-2 text-right">
                        <button
                          onClick={() => handleConfirmAttendance(student.id)}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all inline-flex items-center gap-1 cursor-pointer uppercase tracking-wider ${
                            isSaved
                              ? 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm'
                              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs'
                          }`}
                        >
                          {isSaved ? (
                            <>
                              <CheckCircle size={13} className="stroke-[3]" />
                              Saved
                            </>
                          ) : (
                            <>
                              Confirm
                            </>
                          )}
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

      {/* TERMINAL REPORT CARDS TAB VIEW */}
      {classStudents.length > 0 && activeTab === 'reports' && (() => {
        const activeReportStudent = classStudents.find(s => s.id === selectedStudentIdForReport) || classStudents[0];
        if (!activeReportStudent) return null;

        // Fetch all grade records for this student
        const studentGrades = grades.filter(g => g.studentId === activeReportStudent.id);

        // Overall statistics
        const gradedSubjectsCount = studentGrades.length;
        const totalAveragesSum = studentGrades.reduce((acc, g) => acc + ((g.assignments + g.midterm + g.finalExam) / 3), 0);
        const overallAverage = gradedSubjectsCount > 0 ? Math.round(totalAveragesSum / gradedSubjectsCount) : 0;
        const overallGrade = getLetterGrade(overallAverage);

        // Calculate attendance summary for this student
        const termSummary = attendance.find(a => a.studentId === activeReportStudent.id && a.term === currentTerm);
        let totalDays = 0;
        let presentDays = 0;
        let attPercent = 100;

        if (termSummary && termSummary.totalDays !== undefined && termSummary.presentDays !== undefined) {
          totalDays = termSummary.totalDays;
          presentDays = termSummary.presentDays;
          attPercent = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 100;
        } else {
          // Fallback to day-by-day status records
          const studentAtts = attendance.filter(a => a.studentId === activeReportStudent.id && !a.term);
          totalDays = studentAtts.length;
          const presCount = studentAtts.filter(a => a.status === 'present').length;
          const latCount = studentAtts.filter(a => a.status === 'late').length;
          presentDays = presCount + latCount;
          attPercent = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 100;
        }

        return (
          <div className="space-y-6">
            {/* Student Selector Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Select Student for Terminal Report:</span>
                <select
                  value={selectedStudentIdForReport}
                  onChange={e => setSelectedStudentIdForReport(e.target.value)}
                  className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  {classStudents.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.rollNumber})</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-3xs transition-colors cursor-pointer"
                >
                  <Printer size={14} />
                  Print Report Card
                </button>
              </div>
            </div>

            {/* Main Report Card Layout */}
            <div className="bg-white border border-slate-300 rounded-2xl shadow-md overflow-hidden p-6 md:p-8 max-w-4xl mx-auto space-y-6 border-t-8 border-t-indigo-600 print:border-none print:shadow-none print:p-0">
              {/* Report Header */}
              <div className="text-center pb-6 border-b-2 border-slate-200 space-y-1">
                <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Accra NaCCA Demonstration School</h1>
                <p className="text-slate-500 text-xs font-semibold tracking-wider uppercase">Ministry of Education &bull; Ghana Education Service (GES)</p>
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 text-indigo-800 text-[10px] font-black uppercase tracking-widest rounded-full">
                  Official NaCCA Standards Term Report Card
                </div>
              </div>

              {/* Pupil Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-medium text-slate-700 border-b border-slate-100 pb-5">
                <div className="space-y-2">
                  <div className="flex justify-between border-b border-slate-100 pb-1.5">
                    <span className="text-slate-400">PUPIL'S FULL NAME:</span>
                    <span className="font-bold text-slate-800 uppercase">{activeReportStudent.name}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-1.5">
                    <span className="text-slate-400">ROLL NUMBER:</span>
                    <span className="font-mono font-bold text-slate-800">{activeReportStudent.rollNumber}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-1.5">
                    <span className="text-slate-400 font-semibold text-indigo-600">CLASSROOM LEVEL:</span>
                    <span className="font-bold text-indigo-700 uppercase">{teacher.assignedClass}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between border-b border-slate-100 pb-1.5">
                    <span className="text-slate-400">ACADEMIC TERM:</span>
                    <span className="font-bold text-slate-800 uppercase">{currentTerm === 'Term 1' ? '1st Term, 2026' : currentTerm === 'Term 2' ? '2nd Term, 2026' : '3rd Term, 2026'}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-1.5">
                    <span className="text-slate-400">CURRICULUM BRACKET:</span>
                    <span className="font-bold text-slate-800">{getLevelForClass(teacher.assignedClass)}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-1.5">
                    <span className="text-slate-400 font-semibold text-emerald-600">TERM ATTENDANCE STATUS:</span>
                    <span className="font-bold text-emerald-700">{presentDays}/{totalDays || 3} Days ({attPercent}%)</span>
                  </div>
                </div>
              </div>

              {/* Terminal Performance Scores Table */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Award size={16} className="text-indigo-600" />
                  Subject Grading Entries (NaCCA Standards)
                </h3>
                
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                        <th className="p-3">Subject Name</th>
                        <th className="p-3 text-center">Classwork (30%)</th>
                        <th className="p-3 text-center">Midterm (30%)</th>
                        <th className="p-3 text-center">Final Exam (40%)</th>
                        <th className="p-3 text-center">Total Score (100%)</th>
                        <th className="p-3 text-center">Grade Letter</th>
                        <th className="p-3">Teacher's Remarks / Feedback</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-600 font-medium">
                      {subjects.map(subjectName => {
                        const sGrade = studentGrades.find(g => g.subject === subjectName);
                        
                        if (!sGrade) {
                          return (
                            <tr key={subjectName} className="hover:bg-slate-50/50 bg-slate-50/10">
                              <td className="p-3 font-semibold text-slate-700">{subjectName}</td>
                              <td colSpan={6} className="p-3 text-center text-slate-400 italic">
                                No grade logged for this curriculum subject.
                              </td>
                              <td className="p-3 text-right">
                                <button
                                  onClick={() => onAddGradeRecord(activeReportStudent.id, subjectName, 80, 80, 80, 'Initial Gradebook Entry')}
                                  className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-100 text-[10px] font-bold rounded-lg transition-all"
                                >
                                  Init Grade
                                </button>
                              </td>
                            </tr>
                          );
                        }

                        const totalScore = Math.round((sGrade.assignments + sGrade.midterm + sGrade.finalExam) / 3);
                        const { letter, color } = getLetterGrade(totalScore);

                        return (
                          <tr key={subjectName} className="hover:bg-slate-50/50">
                            <td className="p-3 font-bold text-slate-800">{subjectName}</td>
                            <td className="p-3 text-center font-mono">{sGrade.assignments}%</td>
                            <td className="p-3 text-center font-mono">{sGrade.midterm}%</td>
                            <td className="p-3 text-center font-mono">{sGrade.finalExam}%</td>
                            <td className="p-3 text-center">
                              <span className="px-2 py-1 bg-slate-100 text-slate-700 font-bold rounded font-mono">
                                {totalScore}%
                              </span>
                            </td>
                            <td className="p-3 text-center">
                              <span className={`px-2 py-0.5 border rounded-full font-bold text-[10px] ${color}`}>
                                {letter}
                              </span>
                            </td>
                            <td className="p-3 max-w-[200px] truncate" title={sGrade.feedback}>
                              {sGrade.feedback || <span className="text-slate-400 italic">No feedback provided yet.</span>}
                            </td>
                            <td className="p-3 text-right">
                              <button
                                onClick={() => {
                                  // Instantly switch tabs to grades and select this subject for edit
                                  setSelectedSubject(subjectName);
                                  setActiveTab('grades');
                                  startEditing(sGrade);
                                }}
                                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
                              >
                                Edit Marks
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Terminal Summary Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 text-center space-y-1">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Graded Subjects</span>
                  <span className="block text-2xl font-black text-slate-800">{gradedSubjectsCount} / {subjects.length}</span>
                </div>
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 text-center space-y-1">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Overall Terminal Average</span>
                  <span className="block text-2xl font-black text-slate-800">{overallAverage}%</span>
                </div>
                <div className="bg-indigo-50/30 rounded-xl p-4 border border-indigo-100/50 text-center space-y-1">
                  <span className="block text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Calculated Terminal Grade</span>
                  <span className={`inline-block px-2.5 py-0.5 border rounded-full text-xs font-black uppercase mt-1 ${overallGrade.color}`}>
                    {overallGrade.letter}
                  </span>
                </div>
              </div>

              {/* Official Signatures Section */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-8 border-t border-slate-200 text-center text-xs font-medium text-slate-500">
                <div className="space-y-4">
                  <div className="border-b border-slate-300 pb-2 italic text-slate-800">
                    {teacher.name}
                  </div>
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Classroom Teacher Signature</span>
                </div>
                <div className="space-y-4">
                  <div className="border-b border-slate-300 pb-2 text-indigo-700 font-bold uppercase tracking-wide">
                    APPROVED (NaCCA SYSTEM)
                  </div>
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Head Teacher / Administrator</span>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
