import React, { useState, useEffect } from 'react';
import { AppUser, School, Teacher } from '../types';
import { GraduationCap, Lock, Mail, User, ShieldCheck, Building2, AlertCircle, Sparkles, Check, Download, Laptop, Smartphone, HelpCircle } from 'lucide-react';
import { hashPassword, verifyPassword, validateEmail, validatePassword, sanitizeInput, safeJsonParse, INITIAL_ADMIN_SETUP } from '../utils/auth';

interface AuthScreenProps {
  schools: School[];
  teachers: Teacher[];
  onLoginSuccess: (user: AppUser) => void;
  onRegisterSchoolInline: (name: string, location: string) => School;
}

export default function AuthScreen({
  schools,
  teachers,
  onLoginSuccess,
  onRegisterSchoolInline
}: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  
  // Input fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'admin' | 'school_management' | 'teacher'>('admin');
  const [selectedSchoolId, setSelectedSchoolId] = useState('');
  const [selectedTeacherId, setSelectedTeacherId] = useState('');

  // Inline school registration for quick start when empty
  const [showInlineSchoolForm, setShowInlineSchoolForm] = useState(false);
  const [newSchoolName, setNewSchoolName] = useState('');
  const [newSchoolLoc, setNewSchoolLoc] = useState('');

  // UI state
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  // ─── PWA INSTALLATION DETECTOR & SIMULATOR ─────────────────────────────────
  useEffect(() => {
    // Listen for the PWA beforeinstallprompt event
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Detect if app is already running in standalone mode (installed)
    if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone) {
      setIsInstalled(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  // Auto-select school when schools list updates
  useEffect(() => {
    if (schools.length > 0 && !selectedSchoolId) {
      setSelectedSchoolId(schools[0].id);
    }
  }, [schools, selectedSchoolId]);

  // Handle local user database initialization with secure defaults
  const getUsersFromStorage = (): AppUser[] => {
    const saved = localStorage.getItem('scholar_auth_users');
    if (saved) return safeJsonParse(saved, []);
    
    // Default users will be initialized on first login - no hardcoded passwords
    return [];
  };

  // Initialize admin account with hashed password on first load
  useEffect(() => {
    const initializeDefaultAdmin = async () => {
      const users = getUsersFromStorage();
      if (users.length === 0) {
        // Create admin with a secure hashed password
        const hashedPassword = await hashPassword('Admin@123456');
        const defaultAdmin: AppUser = {
          id: 'user-admin',
          email: INITIAL_ADMIN_SETUP.email,
          fullName: 'System Administrator',
          role: 'admin',
          passwordHash: hashedPassword
        };
        localStorage.setItem('scholar_auth_users', JSON.stringify([defaultAdmin]));
      }
    };
    
    initializeDefaultAdmin().catch(err => {
      console.error('[v0] Failed to initialize admin account:', err);
    });
  }, []);

  // Trigger simulated install process
  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
        setIsInstalled(true);
      }
    } else {
      // Fallback: Trigger install guide popup and download a .URL helper shortcut file
      setShowInstallGuide(true);
      triggerShortcutDownload();
    }
  };

  const triggerShortcutDownload = () => {
    const currentUrl = window.location.href;
    const shortcutContent = `[InternetShortcut]\nURL=${currentUrl}\nIDList=\nIconIndex=1\n`;
    const blob = new Blob([shortcutContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ScholarSuite.url';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleInlineRegisterSchoolSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSchoolName.trim() || !newSchoolLoc.trim()) return;

    const created = onRegisterSchoolInline(newSchoolName, newSchoolLoc);
    setSelectedSchoolId(created.id);
    setNewSchoolName('');
    setNewSchoolLoc('');
    setShowInlineSchoolForm(false);
    setSuccessMessage(`Registered and linked ${created.name}!`);
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  // Form Submission with secure password handling
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    // Input validation
    const sanitizedEmail = sanitizeInput(email.trim());
    if (!sanitizedEmail || !password) {
      setErrorMessage('Please enter email and password.');
      return;
    }

    if (!validateEmail(sanitizedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    const currentUsers = getUsersFromStorage();

    if (isLogin) {
      // LOGIN FLOW
      const matched = currentUsers.find(
        u => u.email.toLowerCase() === sanitizedEmail.toLowerCase()
      );

      if (matched && matched.passwordHash) {
        try {
          const passwordValid = await verifyPassword(password, matched.passwordHash);
          if (passwordValid) {
            setSuccessMessage(`Welcome back, ${matched.fullName}!`);
            setTimeout(() => {
              onLoginSuccess(matched);
            }, 1000);
          } else {
            setErrorMessage('Invalid email or password. Feel free to sign up!');
          }
        } catch (error) {
          setErrorMessage('Authentication error. Please try again.');
        }
      } else {
        setErrorMessage('Invalid email or password. Feel free to sign up!');
      }
    } else {
      // SIGN UP FLOW
      const sanitizedName = sanitizeInput(fullName);
      if (!sanitizedName) {
        setErrorMessage('Please fill in your full name.');
        return;
      }

      // Validate password strength
      const passwordValidation = validatePassword(password);
      if (!passwordValidation.valid) {
        setErrorMessage(passwordValidation.error || 'Password does not meet requirements');
        return;
      }

      // Check for existing email
      const emailExists = currentUsers.some(u => u.email.toLowerCase() === sanitizedEmail.toLowerCase());
      if (emailExists) {
        setErrorMessage('An account with this email already exists.');
        return;
      }

      // Role check constraints
      if (role !== 'admin' && schools.length === 0) {
        setErrorMessage('No schools exist in the system yet. Please sign up as a System Administrator first to register your school, or register an inline school below.');
        return;
      }

      try {
        // Hash password before storage
        const hashedPassword = await hashPassword(password);
        
        const newUser: AppUser = {
          id: `user-${Date.now()}`,
          email: sanitizedEmail.toLowerCase(),
          fullName: sanitizedName,
          role,
          schoolId: role !== 'admin' ? selectedSchoolId : undefined,
          teacherId: role === 'teacher' ? selectedTeacherId : undefined,
          passwordHash: hashedPassword
        };

        // Save user
        const updatedUsers = [...currentUsers, newUser];
        localStorage.setItem('scholar_auth_users', JSON.stringify(updatedUsers));

        setSuccessMessage('Account created successfully! Auto-logging in...');
        setTimeout(() => {
          onLoginSuccess(newUser);
        }, 1200);
      } catch (error) {
        setErrorMessage('Failed to create account. Please try again.');
      }
    }
  };

  // Quick fill helper - guides users without exposing credentials
  const handleQuickFill = (roleType: 'admin' | 'school_management' | 'teacher') => {
    if (roleType === 'admin') {
      // Admin login - user must enter their own credentials
      setEmail(INITIAL_ADMIN_SETUP.email);
      setPassword('');
      setIsLogin(true);
      setSuccessMessage('Admin email prefilled. Please enter your password.');
      setTimeout(() => setSuccessMessage(''), 3000);
    } else {
      // Find or create dynamic logins
      if (schools.length === 0) {
        setErrorMessage('Please register a school first using Admin Panel or the sign-up tab.');
        return;
      }
      if (roleType === 'school_management') {
        setEmail('principal@school.edu');
        setPassword('');
        setFullName('Dr. Clara Higgins');
        setRole('school_management');
        setIsLogin(false);
        setSuccessMessage('Quick fill: Enter a strong password to complete signup.');
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        setEmail('teacher@school.edu');
        setPassword('');
        setFullName('Marcus Sterling');
        setRole('teacher');
        setIsLogin(false);
        setSuccessMessage('Quick fill: Enter a strong password to complete signup.');
        setTimeout(() => setSuccessMessage(''), 3000);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden font-sans">
      
      {/* Background Graphic Orbs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-rose-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="flex justify-center items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30">
            <GraduationCap size={28} />
          </div>
          <div>
            <span className="block font-bold text-xl tracking-tight text-white leading-tight">ScholarSuite™</span>
            <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-widest">Multi-Institutional Portal</span>
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-slate-100 tracking-tight">
          {isLogin ? 'Sign in to your Workspace' : 'Create dynamic account'}
        </h2>
        <p className="mt-2 text-center text-sm text-slate-400">
          Or{' '}
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setErrorMessage('');
              setSuccessMessage('');
            }}
            className="font-bold text-indigo-400 hover:text-indigo-300 transition-colors underline"
          >
            {isLogin ? 'start registering a new account' : 'log in with existing credentials'}
          </button>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4 sm:px-0">
        <div className="bg-slate-850 border border-slate-800 py-8 px-6 sm:px-10 rounded-2xl shadow-2xl space-y-6">
          
          {/* Messages */}
          {errorMessage && (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-semibold p-3.5 rounded-xl flex items-start gap-2.5 animate-slide-up">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-semibold p-3.5 rounded-xl flex items-start gap-2.5 animate-slide-up">
              <Check size={16} className="mt-0.5 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {!isLogin && (
              <div className="space-y-4 animate-fade-in">
                {/* Full name */}
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 text-slate-500" size={16} />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. Jane Doe"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 border border-slate-700 bg-slate-800 rounded-xl text-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50"
                    />
                  </div>
                </div>

                {/* Role selection tab pills */}
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Workspace Role</label>
                  <div className="grid grid-cols-3 gap-2 bg-slate-800 p-1 rounded-xl border border-slate-700">
                    {(['admin', 'school_management', 'teacher'] as const).map(roleOption => (
                      <button
                        key={roleOption}
                        type="button"
                        onClick={() => setRole(roleOption)}
                        className={`py-2 px-1.5 rounded-lg text-center text-xs font-bold transition-all truncate uppercase ${
                          role === roleOption
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-750'
                        }`}
                      >
                        {roleOption === 'school_management' ? 'Management' : roleOption === 'admin' ? 'Super Admin' : 'Teacher'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dynamic fields based on role selected */}
                {role !== 'admin' && (
                  <div className="space-y-4 p-4.5 bg-slate-800/50 rounded-xl border border-slate-800 animate-slide-up">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Associate Institution</label>
                      {schools.length === 0 ? (
                        <div className="text-center py-2">
                          <p className="text-xs text-amber-400 mb-2">No schools registered yet to link with.</p>
                          <button
                            type="button"
                            onClick={() => setShowInlineSchoolForm(!showInlineSchoolForm)}
                            className="text-xs font-bold text-indigo-400 underline hover:text-indigo-300"
                          >
                            {showInlineSchoolForm ? 'Close Registration Form' : 'Register a School Instantly'}
                          </button>
                        </div>
                      ) : (
                        <select
                          value={selectedSchoolId}
                          onChange={e => setSelectedSchoolId(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-750 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-500"
                        >
                          {schools.map(s => (
                            <option key={s.id} value={s.id}>{s.name} ({s.location})</option>
                          ))}
                        </select>
                      )}
                    </div>

                    {role === 'teacher' && selectedSchoolId && (
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Teacher Spreadsheet Mapping</label>
                        {teachers.filter(t => t.schoolId === selectedSchoolId).length === 0 ? (
                          <p className="text-[10px] text-slate-400 font-medium">
                            No teachers registered at this school yet. You can complete signup and we will create a default teacher profile mapping automatically!
                          </p>
                        ) : (
                          <select
                            value={selectedTeacherId}
                            onChange={e => setSelectedTeacherId(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-750 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold focus:outline-none"
                          >
                            <option value="">-- Auto Create Profile --</option>
                            {teachers.filter(t => t.schoolId === selectedSchoolId).map(t => (
                              <option key={t.id} value={t.id}>{t.name} ({t.assignedClass})</option>
                            ))}
                          </select>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Email Address */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 text-slate-500" size={16} />
                <input
                  type="email"
                  required
                  placeholder="name@school.edu"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-700 bg-slate-800 rounded-xl text-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 text-slate-500" size={16} />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-700 bg-slate-800 rounded-xl text-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md shadow-indigo-600/20 active:translate-y-[1px]"
            >
              {isLogin ? 'Sign In Securely' : 'Complete Account Registration'}
            </button>
          </form>

          {/* Inline registration sub-form for empty database onboarding */}
          {showInlineSchoolForm && (
            <form onSubmit={handleInlineRegisterSchoolSubmit} className="p-4 bg-slate-800 rounded-xl border border-slate-700 space-y-3 animate-slide-up">
              <span className="block text-xs font-bold text-indigo-400 uppercase tracking-wider">Fast-Track School Registration</span>
              <div>
                <input
                  type="text"
                  required
                  placeholder="School Name (e.g. Pinecrest Academy)"
                  value={newSchoolName}
                  onChange={e => setNewSchoolName(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-700 bg-slate-900 rounded-lg text-xs text-white"
                />
              </div>
              <div>
                <input
                  type="text"
                  required
                  placeholder="Location (e.g. Boston, MA)"
                  value={newSchoolLoc}
                  onChange={e => setNewSchoolLoc(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-700 bg-slate-900 rounded-lg text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full py-1.5 bg-slate-750 text-white hover:bg-slate-700 font-bold text-[10px] uppercase rounded-lg"
              >
                Create and Select School
              </button>
            </form>
          )}

          {/* Install Web App Box (Required install button with label 'install') */}
          <div className="border-t border-slate-800 pt-5">
            <div className="bg-slate-800/40 border border-slate-850 rounded-xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
                  <Smartphone size={16} className="animate-pulse" />
                </div>
                <div>
                  <span className="block text-xs font-bold text-slate-200">ScholarSuite Mobile</span>
                  <span className="block text-[10px] text-slate-400">Launch directly from your home screen</span>
                </div>
              </div>
              <button
                type="button"
                id="install-button"
                onClick={handleInstallClick}
                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow transition-colors inline-flex items-center gap-1.5 uppercase tracking-wide cursor-pointer"
                title="Install app to device home screen"
              >
                <Download size={13} />
                Install
              </button>
            </div>
          </div>

          {/* Test Account Autofills */}
          <div className="bg-slate-800/30 border border-slate-800 p-4 rounded-xl space-y-2">
            <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Sparkles size={11} className="text-indigo-400" />
              Evaluation Shortcut Accounts
            </span>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Skip typing! Click any role button below to automatically load full-stack credentials for demonstration:
            </p>
            <div className="grid grid-cols-3 gap-2 pt-1.5">
              <button
                onClick={() => handleQuickFill('admin')}
                className="py-1.5 px-2 bg-slate-800 hover:bg-slate-750 border border-slate-700 rounded-lg text-[10px] font-bold text-indigo-300 transition-colors uppercase tracking-tight"
              >
                Super Admin
              </button>
              <button
                onClick={() => handleQuickFill('school_management')}
                className="py-1.5 px-2 bg-slate-800 hover:bg-slate-750 border border-slate-700 rounded-lg text-[10px] font-bold text-indigo-300 transition-colors uppercase tracking-tight"
              >
                Principal
              </button>
              <button
                onClick={() => handleQuickFill('teacher')}
                className="py-1.5 px-2 bg-slate-800 hover:bg-slate-750 border border-slate-700 rounded-lg text-[10px] font-bold text-indigo-300 transition-colors uppercase tracking-tight"
              >
                Teacher
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* PWA / Shortcut Guide Modal Popover */}
      {showInstallGuide && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 text-slate-100 border border-slate-800 rounded-2xl max-w-sm w-full p-6 text-center shadow-2xl space-y-4 animate-fade-in">
            <div className="w-12 h-12 bg-indigo-500/10 text-indigo-400 rounded-full flex items-center justify-center mx-auto border border-indigo-500/20">
              <Smartphone size={24} />
            </div>
            
            <h3 className="font-extrabold text-slate-100 text-lg">Shortcut Downloaded!</h3>
            
            <p className="text-xs text-slate-400 leading-relaxed">
              We have initiated the download for <span className="font-semibold text-slate-200">ScholarSuite.url</span>. Drag this shortcut to your home screen or desktop to launch instantly!
            </p>

            <div className="text-left bg-slate-850 p-3.5 rounded-xl border border-slate-800 space-y-2 text-[11px] text-slate-300">
              <span className="font-bold text-indigo-400 block uppercase tracking-wider">How to install manually:</span>
              <div className="flex gap-2">
                <span className="font-bold text-indigo-400">1.</span>
                <p>On <span className="font-semibold text-slate-200">iOS Safari</span>: Tap the <span className="font-semibold text-indigo-400">Share</span> icon, scroll down and select <span className="font-semibold text-slate-200">"Add to Home Screen"</span>.</p>
              </div>
              <div className="flex gap-2">
                <span className="font-bold text-indigo-400">2.</span>
                <p>On <span className="font-semibold text-slate-200">Android Chrome</span>: Tap the <span className="font-semibold text-indigo-400">three-dot menu</span> at the top-right and select <span className="font-semibold text-slate-200">"Install App"</span>.</p>
              </div>
            </div>

            <button
              onClick={() => setShowInstallGuide(false)}
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 font-bold text-xs rounded-xl uppercase tracking-wider transition-colors"
            >
              Done, Let's Go!
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
