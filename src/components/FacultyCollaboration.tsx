import React, { useState } from 'react';
import { CourseMaterial, FacultyMessage, School } from '../types';
import { BookOpen, FolderDot, Send, Download, Plus, MessageSquarePlus, User, CornerDownRight, MessageCircle, ArrowLeft, Search, Filter } from 'lucide-react';

interface FacultyCollaborationProps {
  school: School;
  department: string;
  materials: CourseMaterial[];
  discussions: FacultyMessage[];
  onAddMaterial: (material: Omit<CourseMaterial, 'id' | 'schoolId' | 'department' | 'uploadedAt'>) => void;
  onAddMessage: (content: string, authorName: string, authorRole: string) => void;
  onAddReply: (messageId: string, content: string, authorName: string, authorRole: string) => void;
  onBackToSchool: () => void;
}

export default function FacultyCollaboration({
  school,
  department,
  materials,
  discussions,
  onAddMaterial,
  onAddMessage,
  onAddReply,
  onBackToSchool,
}: FacultyCollaborationProps) {
  const [activeSubTab, setActiveSubTab] = useState<'materials' | 'board'>('materials');
  const [materialSearch, setMaterialSearch] = useState('');
  const [materialFilter, setMaterialFilter] = useState<string>('all');

  // Filter materials and discussions for this school and department
  const deptMaterials = school ? materials.filter(m => m.schoolId === school.id && m.department === department) : [];
  const deptDiscussions = school ? discussions.filter(d => d.schoolId === school.id && d.department === department) : [];

  // Forms states
  const [isAddingMaterial, setIsAddingMaterial] = useState(false);
  const [mTitle, setMTitle] = useState('');
  const [mType, setMType] = useState<'syllabus' | 'lecture' | 'assignment' | 'reading'>('lecture');
  const [mAuthor, setMAuthor] = useState('');
  const [mDesc, setMDesc] = useState('');
  const [mSize, setMSize] = useState('1.5 MB');

  const [newMessage, setNewMessage] = useState('');
  const [newAuthorName, setNewAuthorName] = useState('');
  const [newAuthorRole, setNewAuthorRole] = useState('');

  // Thread reply states
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [replyAuthorName, setReplyAuthorName] = useState('');
  const [replyAuthorRole, setReplyAuthorRole] = useState('');

  const handleCreateMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim() || !mAuthor.trim() || !mDesc.trim()) return;

    onAddMaterial({
      title: mTitle,
      type: mType,
      authorName: mAuthor,
      description: mDesc,
      fileSize: mSize,
    });

    setMTitle('');
    setMAuthor('');
    setMDesc('');
    setMSize('1.5 MB');
    setIsAddingMaterial(false);
  };

  const handlePostMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !newAuthorName.trim() || !newAuthorRole.trim()) return;

    onAddMessage(newMessage, newAuthorName, newAuthorRole);
    setNewMessage('');
    setNewAuthorName('');
    setNewAuthorRole('');
  };

  const handlePostReply = (e: React.FormEvent, msgId: string) => {
    e.preventDefault();
    if (!replyContent.trim() || !replyAuthorName.trim() || !replyAuthorRole.trim()) return;

    onAddReply(msgId, replyContent, replyAuthorName, replyAuthorRole);
    setReplyContent('');
    setReplyAuthorName('');
    setReplyAuthorRole('');
    setActiveReplyId(null);
  };

  // Filter materials by search & category filter
  const filteredMaterials = deptMaterials.filter(m => {
    const matchesSearch = m.title.toLowerCase().includes(materialSearch.toLowerCase()) || 
                          m.description.toLowerCase().includes(materialSearch.toLowerCase()) ||
                          m.authorName.toLowerCase().includes(materialSearch.toLowerCase());
    const matchesType = materialFilter === 'all' || m.type === materialFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div id="collaboration-panel" className="space-y-6 animate-fade-in">
      {/* Header section with back button */}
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
            <span className="text-xs font-semibold text-indigo-600 uppercase tracking-wide">
              {school.name} &bull; Faculty Space
            </span>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight mt-0.5">
              {department} Department Hub
            </h2>
            <p className="text-slate-500 text-xs">A shared digital commons to organize curricula, publish study materials, and host peer deliberations.</p>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex bg-slate-100/80 p-1 rounded-xl border border-slate-200/50 text-xs font-semibold">
          <button
            onClick={() => setActiveSubTab('materials')}
            className={`px-4 py-2 rounded-lg transition-all flex items-center gap-1.5 ${activeSubTab === 'materials' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <FolderDot size={14} />
            Course Materials ({deptMaterials.length})
          </button>
          <button
            onClick={() => setActiveSubTab('board')}
            className={`px-4 py-2 rounded-lg transition-all flex items-center gap-1.5 ${activeSubTab === 'board' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <MessageCircle size={14} />
            Faculty Discussion Board ({deptDiscussions.length})
          </button>
        </div>
      </div>

      {/* COURSE MATERIALS ARCHIVE */}
      {activeSubTab === 'materials' && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Search and Filters */}
            <div className="flex flex-1 max-w-md gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search resources, authors..."
                  value={materialSearch}
                  onChange={e => setMaterialSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <select
                value={materialFilter}
                onChange={e => setMaterialFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 bg-white rounded-lg text-xs font-semibold text-slate-600 focus:outline-none"
              >
                <option value="all">All Files</option>
                <option value="syllabus">Syllabi</option>
                <option value="lecture">Lectures</option>
                <option value="assignment">Assignments</option>
                <option value="reading">Readings</option>
              </select>
            </div>

            <button
              onClick={() => setIsAddingMaterial(!isAddingMaterial)}
              className="inline-flex items-center gap-1 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg transition-all"
            >
              <Plus size={14} />
              Publish Resource
            </button>
          </div>

          {/* Create Course Material Form Modal */}
          {isAddingMaterial && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-600">Publish Curriculum Material</h4>
              <form onSubmit={handleCreateMaterial} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Resource Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Unit 3 Trigonometry Worksheets"
                      value={mTitle}
                      onChange={e => setMTitle(e.target.value)}
                      className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Author Name</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Mrs. Sarah Jenkins"
                        value={mAuthor}
                        onChange={e => setMAuthor(e.target.value)}
                        className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Resource Type</label>
                      <select
                        value={mType}
                        onChange={e => setMType(e.target.value as any)}
                        className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs font-semibold text-slate-600"
                      >
                        <option value="syllabus">Syllabus Guide</option>
                        <option value="lecture">Lecture Slide</option>
                        <option value="assignment">Assignment / Practice</option>
                        <option value="reading">Supplementary Reading</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Resource Summary / Syllabus Topic</label>
                    <textarea
                      required
                      rows={2}
                      placeholder="e.g. Supplementary worksheets covering inverse sine, cosine, tangent operations and exercises."
                      value={mDesc}
                      onChange={e => setMDesc(e.target.value)}
                      className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                    ></textarea>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Simulated File Size</label>
                      <input
                        type="text"
                        placeholder="e.g. 1.5 MB"
                        value={mSize}
                        onChange={e => setMSize(e.target.value)}
                        className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        type="submit"
                        className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg transition-all"
                      >
                        Upload to Cloud Drive
                      </button>
                    </div>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* Files Archive List */}
          {filteredMaterials.length === 0 ? (
            <div className="p-12 text-center bg-slate-50 border border-slate-150 rounded-xl">
              <FolderDot className="mx-auto text-slate-400 mb-2" size={32} />
              <h4 className="font-bold text-slate-700 text-sm">No materials matching filters</h4>
              <p className="text-slate-500 text-xs mt-1">Try resetting the type filter or revising your search keyword query.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredMaterials.map(m => {
                const isSyllabus = m.type === 'syllabus';
                const isLecture = m.type === 'lecture';
                const isAssignment = m.type === 'assignment';

                const badgeBg = 
                  isSyllabus ? 'bg-indigo-50 text-indigo-700 border-indigo-100' :
                  isLecture ? 'bg-blue-50 text-blue-700 border-blue-100' :
                  isAssignment ? 'bg-rose-50 text-rose-700 border-rose-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100';

                return (
                  <div key={m.id} className="bg-white border border-slate-200 hover:border-indigo-150 p-4 rounded-xl flex flex-col justify-between hover:shadow-xs transition-all">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <span className={`px-2 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wider ${badgeBg}`}>
                          {m.type}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium font-mono">{m.fileSize}</span>
                      </div>
                      <h4 className="font-bold text-slate-800 text-sm leading-snug">{m.title}</h4>
                      <p className="text-slate-500 text-xs leading-normal">{m.description}</p>
                    </div>

                    <div className="pt-4 border-t border-slate-50 mt-4 flex items-center justify-between">
                      <div>
                        <span className="block text-[10px] text-slate-400 font-semibold uppercase">Uploaded by</span>
                        <span className="text-slate-700 text-xs font-semibold flex items-center gap-1">
                          <User size={10} className="text-slate-400" />
                          {m.authorName}
                        </span>
                      </div>
                      <button
                        onClick={() => alert(`Simulating file download: "${m.title}" (${m.fileSize})`)}
                        className="p-2 bg-slate-50 border border-slate-150 hover:bg-indigo-50 hover:border-indigo-200 text-slate-600 hover:text-indigo-700 rounded-lg transition-all"
                        title="Download Document"
                      >
                        <Download size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* DISCUSSION MESSAGE BOARD */}
      {activeSubTab === 'board' && (
        <div className="space-y-6 animate-fade-in">
          {/* Create New Topic Form */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
              <MessageSquarePlus className="text-indigo-600" size={18} />
              Open a New Peer Dialogue
            </h3>

            <form onSubmit={handlePostMessage} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Your Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Alana Vane"
                    value={newAuthorName}
                    onChange={e => setNewAuthorName(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Your Title / Department Role</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. World History Instructor"
                    value={newAuthorRole}
                    onChange={e => setNewAuthorRole(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Topic Outline / Message Content</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Share ideas, agenda items, lab booking coordinates, or syllabus reviews with other department peers..."
                  value={newMessage}
                  onChange={e => setNewMessage(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500/20"
                ></textarea>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg transition-all"
                >
                  <Send size={12} />
                  Post Topic Thread
                </button>
              </div>
            </form>
          </div>

          {/* Active Discussion Feed */}
          <div className="space-y-4">
            <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Active Peer Discussions</h4>

            {deptDiscussions.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 border border-slate-150 rounded-xl">
                <MessageCircle className="mx-auto text-slate-400 mb-1" size={28} />
                <h5 className="font-bold text-slate-600 text-xs">No active threads in {department} yet</h5>
                <p className="text-slate-500 text-[10px] mt-0.5">Start the dialogue by posting the first lesson planning note above.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {deptDiscussions.map(msg => (
                  <div key={msg.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 hover:border-slate-300 transition-all">
                    {/* Thread Original Post */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-indigo-600 font-bold text-xs uppercase">
                            {msg.authorName.charAt(0)}
                          </div>
                          <div>
                            <span className="block font-bold text-slate-800 text-xs">{msg.authorName}</span>
                            <span className="text-[10px] text-slate-400 font-medium">{msg.authorRole}</span>
                          </div>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">{msg.timestamp}</span>
                      </div>
                      <p className="text-slate-600 text-xs font-medium leading-relaxed bg-slate-50/50 p-3 rounded-lg border border-slate-100/30">
                        {msg.content}
                      </p>
                    </div>

                    {/* Replies list */}
                    {msg.replies && msg.replies.length > 0 && (
                      <div className="pl-6 border-l-2 border-slate-100 space-y-3.5">
                        {msg.replies.map(reply => (
                          <div key={reply.id} className="space-y-1.5 animate-fade-in">
                            <div className="flex items-center justify-between text-[10px]">
                              <div className="flex items-center gap-1.5">
                                <CornerDownRight size={12} className="text-slate-400" />
                                <span className="font-bold text-slate-700">{reply.authorName}</span>
                                <span className="text-slate-400">({reply.authorRole})</span>
                              </div>
                              <span className="text-slate-400 font-mono">{reply.timestamp}</span>
                            </div>
                            <p className="pl-4 text-slate-500 text-xs leading-relaxed">
                              {reply.content}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Inline Reply Form Toggle */}
                    <div className="pt-2 flex items-center justify-between">
                      <span className="text-[10px] text-indigo-600 font-bold flex items-center gap-1">
                        <MessageCircle size={12} />
                        {msg.replies ? msg.replies.length : 0} peer replies
                      </span>

                      {activeReplyId !== msg.id ? (
                        <button
                          onClick={() => {
                            setActiveReplyId(msg.id);
                            setReplyContent('');
                          }}
                          className="px-2.5 py-1 bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:border-slate-300 text-slate-600 font-bold text-[11px] rounded transition-all"
                        >
                          Add Reply
                        </button>
                      ) : (
                        <button
                          onClick={() => setActiveReplyId(null)}
                          className="px-2.5 py-1 text-slate-400 hover:text-slate-600 font-semibold text-[11px]"
                        >
                          Close Form
                        </button>
                      )}
                    </div>

                    {activeReplyId === msg.id && (
                      <form
                        onSubmit={e => handlePostReply(e, msg.id)}
                        className="p-4 bg-slate-50/50 border border-slate-150 rounded-xl space-y-3 animate-slide-up"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Your Name</label>
                            <input
                              type="text"
                              required
                              placeholder="Your full name"
                              value={replyAuthorName}
                              onChange={e => setReplyAuthorName(e.target.value)}
                              className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Your Title / Role</label>
                            <input
                              type="text"
                              required
                              placeholder="Title in department"
                              value={replyAuthorRole}
                              onChange={e => setReplyAuthorRole(e.target.value)}
                              className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Your Reply</label>
                          <textarea
                            required
                            rows={1.5}
                            placeholder="Write your brief follow up response..."
                            value={replyContent}
                            onChange={e => setReplyContent(e.target.value)}
                            className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs focus:ring-2 focus:ring-indigo-500/20"
                          ></textarea>
                        </div>

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveReplyId(null)}
                            className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-500 text-xs font-semibold rounded-lg"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-all"
                          >
                            Send Reply
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
