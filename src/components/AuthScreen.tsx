import React, { useState } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  updateProfile,
  sendPasswordResetEmail
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { ref, get, set, update } from 'firebase/database';
import { auth, db, rtdb } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { Phone, Lock, User, Eye, EyeOff, ShieldCheck, Loader2, X, Check, Mail } from 'lucide-react';
import { cn } from '../utils';

export default function AuthScreen(props: { onAuthSuccess?: () => void }) {
  const { loginAdmin } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [isAdminLogin, setIsAdminLogin] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [toast, setToast] = useState<{ message: string, type: 'error' | 'success' } | null>(null);

  const showToast = (message: string, type: 'error' | 'success' = 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const [formData, setFormData] = useState({
    mobile: '',
    email: '',
    password: '',
    confirmPassword: '',
    name: ''
  });

  const [resetEmail, setResetEmail] = useState('');
  const [adminId, setAdminId] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail) {
      showToast('ইমেইল অ্যাড্রেস দিন', 'error');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await sendPasswordResetEmail(auth, resetEmail);
      setSuccess('পাসওয়ার্ড রিসেট ইমেইল পাঠানো হয়েছে। আপনার ইনবক্স চেক করুন।');
      setTimeout(() => {
        setIsForgotPassword(false);
        setSuccess('');
      }, 5000);
    } catch (err: any) {
      console.error("Reset password error:", err);
      if (err.code === 'auth/user-not-found') {
        setError('এই ইমেইল দিয়ে কোনো অ্যাকাউন্ট পাওয়া যায়নি');
      } else {
        setError('পাসওয়ার্ড রিসেট ইমেইল পাঠাতে সমস্যা হয়েছে');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    if (!adminId) {
      showToast('অ্যাডমিন আইডি লিখুন', 'error');
      setLoading(false);
      return;
    }
    
    if (adminId.length !== 8 || !/^\d+$/.test(adminId)) {
      showToast('শুধু ৮ সংখ্যার অ্যাডমিন আইডি দিন', 'error');
      setLoading(false);
      return;
    }

    try {
      const adminRef = ref(rtdb, 'Admin');
      const snapshot = await get(adminRef);
      
      if (snapshot.exists()) {
        const dbAdminId = snapshot.val();
        if (adminId === String(dbAdminId)) {
          // Sign in to Firebase Auth as admin
          try {
            await signInWithEmailAndPassword(auth, 'admin@app.com', adminId);
          } catch (authErr: any) {
            if (authErr.code === 'auth/user-not-found' || authErr.code === 'auth/invalid-credential') {
              // Create the admin user if it doesn't exist
              const userCredential = await createUserWithEmailAndPassword(auth, 'admin@app.com', adminId);
              await setDoc(doc(db, 'users', userCredential.user.uid), {
                uid: userCredential.user.uid,
                role: 'admin',
                email: 'admin@app.com',
                name: 'Admin',
                status: 'active',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
              });
            } else {
              throw authErr;
            }
          }
          setSuccess('সফলভাবে অ্যাডমিন লগইন হয়েছে!');
          setTimeout(() => loginAdmin(), 1000);
        } else {
          showToast('ভুল অ্যাডমিন আইডি', 'error');
        }
      } else {
        showToast('ডেটাবেইস সংযোগে সমস্যা হয়েছে', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('ডেটাবেইস সংযোগে সমস্যা হয়েছে', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    // For login, if they enter mobile, we might still need to support the old mobile@app.com
    // But for new users, we use their real email.
    let authIdentifier = formData.email;
    if (isLogin) {
      // If login, they might enter email or mobile in the email field
      if (!formData.email.includes('@')) {
        authIdentifier = `${formData.email}@app.com`; // Fallback for old mobile logins
      }
    }

    try {
      if (isLogin) {
        // Login
        const userCredential = await signInWithEmailAndPassword(auth, authIdentifier, formData.password);
        
        // Update lastLoginAt in RTDB
        try {
          await update(ref(rtdb, `users/${userCredential.user.uid}`), {
            lastLoginAt: new Date().toISOString()
          });
        } catch (e) {
          console.error("Failed to update lastLoginAt", e);
        }

        setSuccess('সফলভাবে লগইন হয়েছে!');
        if (props.onAuthSuccess) props.onAuthSuccess();
      } else {
        // Register
        if (formData.password !== formData.confirmPassword) {
          throw new Error('পাসওয়ার্ড মিলছে না');
        }
        if (formData.mobile.length < 11) {
          throw new Error('সঠিক মোবাইল নাম্বার দিন');
        }
        if (!formData.email || !formData.email.includes('@')) {
          throw new Error('সঠিক ইমেইল অ্যাড্রেস দিন');
        }

        const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
        const user = userCredential.user;

        await updateProfile(user, { displayName: formData.name });

        const now = new Date().toISOString();
        // Save to Firestore
        const userData = {
          uid: user.uid,
          mobile: formData.mobile,
          email: formData.email,
          name: formData.name || 'ব্যবহারকারী',
          role: 'user',
          status: 'active',
          createdAt: now,
          updatedAt: now,
          lastLoginAt: now,
        };

        await setDoc(doc(db, 'users', user.uid), userData);

        // Save to Realtime Database
        try {
          await set(ref(rtdb, `users/${user.uid}`), userData);
        } catch (rtdbErr) {
          console.error("Failed to save to RTDB:", rtdbErr);
        }

        setSuccess('আপনার অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে');
        if (props.onAuthSuccess) props.onAuthSuccess();
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('ইমেইল/মোবাইল বা পাসওয়ার্ড ভুল');
      } else if (err.code === 'auth/email-already-in-use') {
        showToast('এই ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট খোলা হয়েছে');
      } else {
        setError(err.message || 'কিছু একটা ভুল হয়েছে');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white p-8">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={cn(
              "fixed top-4 left-4 right-4 z-[100] p-4 rounded-2xl shadow-lg border flex items-center gap-3",
              toast.type === 'error' ? "bg-red-50 border-red-100 text-red-600" : "bg-green-50 border-green-100 text-green-600"
            )}
          >
            <div className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
              toast.type === 'error' ? "bg-red-500 text-white" : "bg-green-500 text-white"
            )}>
              {toast.type === 'error' ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
            </div>
            <p className="font-medium text-sm">{toast.message}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="text-center mb-8">
        <h1 className="text-2xl font-black text-gray-900 tracking-tight">
          {isAdminLogin ? 'অ্যাডমিন পোর্টাল' : (isForgotPassword ? 'পাসওয়ার্ড রিসেট' : (isLogin ? 'স্বাগতম' : 'নতুন অ্যাকাউন্ট'))}
        </h1>
        <p className="text-gray-500 mt-1 text-sm">
          {isAdminLogin ? 'অ্যাডমিন আইডি দিয়ে প্রবেশ করুন' : (isForgotPassword ? 'আপনার ইমেইল দিন, আমরা রিসেট লিংক পাঠাবো' : (isLogin ? 'আপনার অ্যাকাউন্টে লগইন করুন' : 'আপনার তথ্য দিয়ে শুরু করুন'))}
        </p>
      </div>

      {isAdminLogin ? (
        <form onSubmit={handleAdminAuth} className="space-y-4">
          <div className="relative group">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-primary transition-colors" />
            <input
              type="text"
              name="adminId"
              placeholder="অ্যাডমিন আইডি"
              required
              maxLength={8}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
              onChange={(e) => {
                setAdminId(e.target.value);
                setError('');
              }}
              value={adminId}
            />
          </div>
          <AnimatePresence>
            {error && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-red-500 text-xs text-center font-medium">{error}</motion.p>}
            {success && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-green-500 text-xs text-center font-medium">{success}</motion.p>}
          </AnimatePresence>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gray-900 text-white rounded-xl font-bold hover:bg-black transition-all flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'প্রবেশ করুন'}
          </button>
        </form>
      ) : isForgotPassword ? (
        <form onSubmit={handleForgotPassword} className="space-y-4">
          <div className="relative group">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-primary transition-colors" />
            <input
              type="email"
              placeholder="আপনার ইমেইল অ্যাড্রেস"
              required
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
              value={resetEmail}
              onChange={(e) => {
                setResetEmail(e.target.value);
                setError('');
              }}
            />
          </div>
          <AnimatePresence>
            {error && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-red-500 text-xs text-center font-medium">{error}</motion.p>}
            {success && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-green-500 text-xs text-center font-medium">{success}</motion.p>}
          </AnimatePresence>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'রিসেট লিংক পাঠান'}
          </button>
          <button 
            type="button"
            onClick={() => {
              setIsForgotPassword(false);
              setError('');
              setSuccess('');
            }}
            className="w-full py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-all"
          >
            ফিরে যান
          </button>
        </form>
      ) : (
        <form onSubmit={handleAuth} className="space-y-4">
          {!isLogin && (
            <div className="relative group">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-primary transition-colors" />
              <input
                type="text"
                name="name"
                placeholder="আপনার নাম"
                required
                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                onChange={handleChange}
              />
            </div>
          )}

          <div className="relative group">
            {isLogin ? <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-primary transition-colors" /> : <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-primary transition-colors" />}
            <input
              type={isLogin ? "text" : "email"}
              name="email"
              placeholder={isLogin ? "ইমেইল বা মোবাইল নাম্বার" : "ইমেইল অ্যাড্রেস"}
              required
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
              onChange={handleChange}
            />
          </div>

          {!isLogin && (
            <div className="relative group">
              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-primary transition-colors" />
              <input
                type="tel"
                name="mobile"
                placeholder="মোবাইল নাম্বার"
                required
                pattern="01[3-9][0-9]{8}"
                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                onChange={handleChange}
              />
            </div>
          )}

          <div className="relative group">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-primary transition-colors" />
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="পাসওয়ার্ড"
              required
              minLength={6}
              className="w-full pl-12 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
              onChange={handleChange}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary"
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>

          {!isLogin && (
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-primary transition-colors" />
              <input
                type="password"
                name="confirmPassword"
                placeholder="পুনরায় পাসওয়ার্ড"
                required
                minLength={6}
                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                onChange={handleChange}
              />
            </div>
          )}

          {isLogin && (
            <div className="flex justify-end">
              <button 
                type="button"
                onClick={() => {
                  setIsForgotPassword(true);
                  setError('');
                  setSuccess('');
                }}
                className="text-xs font-bold text-primary hover:underline"
              >
                পাসওয়ার্ড ভুলে গেছেন?
              </button>
            </div>
          )}

          <AnimatePresence>
            {error && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-red-500 text-xs text-center font-medium">{error}</motion.p>}
            {success && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-green-500 text-xs text-center font-medium">{success}</motion.p>}
          </AnimatePresence>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (isLogin ? 'লগইন' : 'অ্যাকাউন্ট তৈরি')}
          </button>
        </form>
      )}

      <div className="mt-6 text-center space-y-3">
        {!isAdminLogin && !isForgotPassword && (
          <button 
            onClick={() => {
              setIsLogin(!isLogin);
              setIsAdminLogin(false);
            }}
            className="text-sm text-gray-600 hover:text-primary transition-colors"
          >
            {isLogin ? 'নতুন অ্যাকাউন্ট তৈরি করুন' : 'ইতিমধ্যে অ্যাকাউন্ট আছে? লগইন করুন'}
          </button>
        )}
        
        {!isForgotPassword && (
          <button 
            onClick={() => {
              setIsAdminLogin(!isAdminLogin);
              setIsLogin(true);
              setError('');
              setSuccess('');
            }}
            className="block w-full text-xs text-gray-400 hover:text-gray-600 transition-colors pt-4 border-t border-gray-100"
          >
            {isAdminLogin ? 'ইউজার লগইন' : 'অ্যাডমিন লগইন'}
          </button>
        )}
      </div>
    </div>
  );
}
