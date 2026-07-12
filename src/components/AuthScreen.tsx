import React, { useState, useEffect } from 'react';
import { AppUser, School, Teacher } from '../types';
import { GoogleLogin } from '@react-oauth/google';
import { GraduationCap, Lock, Mail, User, AlertCircle, Check, ArrowRight, CheckCircle2 } from 'lucide-react';
import { hashPassword, verifyPassword, validateEmail, validatePassword, sanitizeInput, safeJsonParse } from '../utils/auth';
import { isAuthorizedAdminEmail, createAdminFromGoogleProfile, saveGoogleAuthUser } from '../utils/oauth';
import { createPendingRegistration, sendVerificationEmail, findPendingRegistrationByToken, verifyAndConvertRegistration, getPendingRegistrations, savePendingRegistrations } from '../utils/email';

interface AuthScreenProps {
  schools: School[];
  teachers: Teacher[];
  onLoginSuccess: (user: AppUser) => void;
}

type Tab = 'admin' | 'register' | 'verify';

export default function AuthScreen({
  schools,
  teachers,
  onLoginSuccess
}: AuthScreenProps) {
  const [activeTab, setActiveTab] = useState<Tab>('admin');
  
  // Registration form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'school_management' | 'teacher'>('school_management');
  const [selectedSchoolId, setSelectedSchoolId] = useState(schools[0]?.id || '');

  // Email verification state
  const [verificationToken, setVerificationToken] = useState('');
  const [verificationEmail, setVerificationEmail] = useState('');

  // UI state
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Check for verification token in URL on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('verify');
    if (token) {
      setVerificationToken(token);
      setActiveTab('verify');
      handleVerifyEmail(token);
    }
  }, []);

  // Handle Google OAuth success
  const handleGoogleSuccess = async (credentialResponse: any) => {
    try {
      setIsLoading(true);
      setErrorMessage('');

      // Decode JWT token to get user info
      const base64Url = credentialResponse.credential.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map((c) => {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      const profile = JSON.parse(jsonPayload);

      // Check if email is authorized to be admin
      if (!isAuthorizedAdminEmail(profile.email)) {
        setErrorMessage(`Email ${profile.email} is not authorized to sign in as admin. Please contact your system administrator.`);
        return;
      }

      // Create admin user from Google profile
      const adminUser = createAdminFromGoogleProfile({
        email: profile.email,
        name: profile.name,
        picture: profile.picture,
        sub: profile.sub
      });

      // Save to storage and login
      saveGoogleAuthUser(adminUser);
      localStorage.setItem('scholar_logged_in_user', JSON.stringify(adminUser));
      
      setSuccessMessage('Welcome, Admin! Redirecting...');
      setTimeout(() => {
        onLoginSuccess(adminUser);
      }, 500);
    } catch (error) {
      console.error('[v0] Google OAuth error:', error);
      setErrorMessage('Failed to process Google sign-in. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle registration
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    // Validation
    const sanitizedEmail = sanitizeInput(email.trim());
    const sanitizedName = sanitizeInput(fullName.trim());

    if (!sanitizedEmail || !sanitizedName || !password) {
      setErrorMessage('Please fill in all fields.');
      return;
    }

    if (!validateEmail(sanitizedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      setErrorMessage(passwordValidation.error || 'Password does not meet requirements');
      return;
    }

    // Check if school is required
    if (!schools || schools.length === 0) {
      setErrorMessage('No schools registered yet. Please contact your system administrator.');
      return;
    }

    if (!selectedSchoolId) {
      setErrorMessage('Please select a school.');
      return;
    }

    // Check if email already exists
    const users = safeJsonParse(localStorage.getItem('scholar_auth_users'), []);
    if (users.some((u: AppUser) => u.email.toLowerCase() === sanitizedEmail.toLowerCase())) {
      setErrorMessage('This email is already registered.');
      return;
    }

    // Check if already pending
    const pending = getPendingRegistrations();
    if (pending.some(p => p.email.toLowerCase() === sanitizedEmail.toLowerCase())) {
      setErrorMessage('Registration already pending for this email. Please check your inbox for verification link.');
      return;
    }

    try {
      setIsLoading(true);

      // Hash password
      const hashedPassword = await hashPassword(password);

      // Create pending registration
      const registration = createPendingRegistration({
        email: sanitizedEmail,
        fullName: sanitizedName,
        role,
        passwordHash: hashedPassword,
        schoolId: selectedSchoolId
      });

      // Save pending registration
      const updatedPending = [...pending, registration];
      savePendingRegistrations(updatedPending);

      // Send verification email
      const emailSent = await sendVerificationEmail(
        sanitizedEmail,
        sanitizedName,
        registration.verificationToken
      );

      if (emailSent) {
        setSuccessMessage('Registration successful! Check your email for verification link.');
        setEmail('');
        setPassword('');
        setConfirmPassword('');
        setFullName('');
        
        // Show verification email tip for demo
        console.log('[v0] Verification email logs:', localStorage.getItem('scholar_email_logs'));
      } else {
        setErrorMessage('Failed to send verification email. Please try again.');
      }
    } catch (error) {
      console.error('[v0] Registration error:', error);
      setErrorMessage('Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle email verification
  const handleVerifyEmail = async (token: string) => {
    try {
      setIsLoading(true);

      // Find and verify registration
      const registration = verifyAndConvertRegistration(token);

      if (!registration) {
        setErrorMessage('Verification link is invalid or has expired. Please register again.');
        return;
      }

      // Create user from pending registration
      const newUser: AppUser = {
        id: `user-${Date.now()}`,
        email: registration.email,
        fullName: registration.fullName,
        role: registration.role,
        schoolId: registration.schoolId,
        passwordHash: registration.passwordHash,
        emailVerified: true
      };

      // Save to users storage
      const users = safeJsonParse(localStorage.getItem('scholar_auth_users'), []);
      users.push(newUser);
      localStorage.setItem('scholar_auth_users', JSON.stringify(users));

      setSuccessMessage('Email verified! Your account is now active. Redirecting...');
      setTimeout(() => {
        localStorage.setItem('scholar_logged_in_user', JSON.stringify(newUser));
        onLoginSuccess(newUser);
      }, 1000);
    } catch (error) {
      console.error('[v0] Email verification error:', error);
      setErrorMessage('Email verification failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-8 text-white">
          <div className="flex items-center justify-center gap-2 mb-2">
            <GraduationCap className="w-8 h-8" />
            <h1 className="text-2xl font-bold">Scholar LMS</h1>
          </div>
          <p className="text-blue-100 text-center text-sm">Education Management System</p>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('admin')}
            className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
              activeTab === 'admin'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Admin Login
          </button>
          <button
            onClick={() => setActiveTab('register')}
            className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
              activeTab === 'register'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Register
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Admin Login Tab */}
          {activeTab === 'admin' && (
            <div className="space-y-4">
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-2">Super Admin Sign In</h2>
                <p className="text-sm text-gray-600">Sign in with your Google account</p>
              </div>

              {errorMessage && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex gap-2">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700">{errorMessage}</p>
                </div>
              )}

              {successMessage && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex gap-2">
                  <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-green-700">{successMessage}</p>
                </div>
              )}

              <div className="flex justify-center">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={() => setErrorMessage('Google sign-in failed. Please try again.')}
                  text="signin_with"
                />
              </div>

              <div className="pt-4 border-t border-gray-200">
                <p className="text-xs text-gray-500 text-center">
                  Only authorized Google accounts can sign in as admin
                </p>
              </div>
            </div>
          )}

          {/* Register Tab */}
          {activeTab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Create Account</h2>
              </div>

              {errorMessage && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex gap-2">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700">{errorMessage}</p>
                </div>
              )}

              {successMessage && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex gap-2">
                  <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-green-700">{successMessage}</p>
                </div>
              )}

              {/* Full Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="John Doe"
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="your@email.com"
                />
              </div>

              {/* Role */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'school_management' | 'teacher')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="school_management">School Management</option>
                  <option value="teacher">Teacher</option>
                </select>
              </div>

              {/* School Selection */}
              {schools.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">School</label>
                  <select
                    value={selectedSchoolId}
                    onChange={(e) => setSelectedSchoolId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {schools.map((school) => (
                      <option key={school.id} value={school.id}>
                        {school.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Password */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Min 8 chars, 1 uppercase, 1 number"
                />
                <p className="text-xs text-gray-500 mt-1">Requires 8+ characters, uppercase letter, and number</p>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Confirm your password"
                />
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                {isLoading ? 'Creating account...' : 'Create Account'}
                {!isLoading && <ArrowRight className="w-4 h-4" />}
              </button>

              <p className="text-xs text-gray-500 text-center">
                A verification link will be sent to your email
              </p>
            </form>
          )}

          {/* Verify Tab */}
          {activeTab === 'verify' && (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto" />
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Email Verified!</h2>
                <p className="text-sm text-gray-600 mt-2">Your account has been verified and is now active.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="fixed bottom-4 right-4">
        <button
          onClick={() => {
            const logs = JSON.parse(localStorage.getItem('scholar_email_logs') || '[]');
            if (logs.length > 0) {
              console.log('Email verification logs:', logs);
              alert('Check console for email verification logs');
            }
          }}
          className="text-xs text-gray-600 hover:text-gray-900 underline"
        >
          View Email Logs
        </button>
      </div>
    </div>
  );
}
