import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Droplets, Mail, Lock, LogIn, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Left Side - Visual */}
      <div className="hidden md:flex md:w-1/2 bg-emerald-600 p-12 flex-col justify-between text-white relative overflow-hidden">
        <div className="relative z-10 flex items-center gap-2">
          <Droplets className="w-8 h-8 fill-current" />
          <span className="text-2xl font-bold tracking-tight">BloodLife</span>
        </div>

        <div className="relative z-10">
          <h2 className="text-5xl font-bold mb-6">Welcome Back Hero.</h2>
          <p className="text-xl text-emerald-100 max-w-md">
            Sign in to check for new SOS alerts and manage your life-saving donations.
          </p>
        </div>

        <div className="relative z-10 text-sm text-emerald-200">
          © 2024 BloodLife Platform. Helping hearts beat longer.
        </div>

        {/* Decorative circle */}
        <div className="absolute top-1/2 -right-20 w-80 h-80 bg-emerald-500 rounded-full blur-3xl opacity-50"></div>
        <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-emerald-700 rounded-full blur-3xl opacity-50"></div>
      </div>

      {/* Right Side - Form */}
      <div className="flex-1 bg-white flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="md:hidden flex items-center gap-2 mb-8 justify-center">
            <Droplets className="text-emerald-600 w-8 h-8 fill-current" />
            <span className="text-2xl font-bold tracking-tight text-emerald-600">BloodLife</span>
          </div>

          <h3 className="text-3xl font-bold text-gray-900 mb-2">Login to Account</h3>
          <p className="text-gray-500 mb-8">Enter your details to access your dashboard</p>

          {error && (
            <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl mb-6 text-sm flex items-center gap-2">
              <Shield className="w-4 h-4" /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                  placeholder="name@gmail.com"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-2">
                <label className="block text-sm font-semibold text-gray-700">Password</label>
                <a href="#" className="text-sm text-emerald-600 hover:text-emerald-700 font-medium">Forgot password?</a>
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-emerald-600 text-white rounded-xl font-bold text-lg flex items-center justify-center gap-3 hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100 disabled:opacity-50"
            >
              {isSubmitting ? 'Logging in...' : 'Sign In'} <LogIn className="w-5 h-5" />
            </button>
          </form>

          <p className="mt-8 text-center text-gray-600">
            Don't have an account? {' '}
            <Link to="/register" className="text-emerald-600 font-bold hover:text-emerald-700">Create Account</Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
