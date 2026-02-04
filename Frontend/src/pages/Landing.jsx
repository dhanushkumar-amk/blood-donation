import React from 'react';
import { motion } from 'framer-motion';
import { Heart, Droplets, Shield, Users, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const Landing = () => {
  return (
    <div className="min-h-screen hero-gradient">
      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 glass-morphism py-4 px-6 md:px-12 flex justify-between items-center text-gray-900 border-b border-gray-100">
        <div className="flex items-center gap-2 cursor-pointer">
          <Droplets className="text-emerald-600 w-8 h-8 fill-current" />
          <span className="text-2xl font-bold tracking-tight text-emerald-600">BloodLife</span>
        </div>
        <div className="hidden md:flex items-center gap-8 font-medium">
          <a href="#how-it-works" className="hover:text-emerald-500 transition-colors">How it Works</a>
          <a href="#about" className="hover:text-emerald-500 transition-colors">About Us</a>
          <Link to="/login" className="px-5 py-2 hover:text-emerald-500 transition-colors">Login</Link>
          <Link to="/register" className="px-6 py-2.5 bg-emerald-600 text-white rounded-full hover:bg-emerald-700 transition-all shadow-lg hover:shadow-emerald-200">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="pt-32 pb-20 px-6 md:px-12 max-w-7xl mx-auto flex flex-col md:flex-row items-center gap-12">
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          className="flex-1 text-center md:text-left"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-emerald-50 text-emerald-600 text-sm font-semibold mb-6 border border-emerald-100 italic">
            #1 Trusted Platform for Blood Donation
          </span>
          <h1 className="text-5xl md:text-7xl font-extrabold leading-tight text-gray-900 mb-8">
            Every Drop <span className="text-emerald-600">Saves a Life.</span>
          </h1>
          <p className="text-lg text-gray-600 mb-10 max-w-lg leading-relaxed">
            Connect with nearby donors or hospitals instantly. Our smart SOS system ensures that blood reaches those in need exactly when they need it.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
            <Link to="/register" className="px-8 py-4 bg-emerald-600 text-white rounded-xl font-bold text-lg flex items-center justify-center gap-3 hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100 transform hover:-translate-y-1">
              Be a Life Saver <ArrowRight className="w-5 h-5" />
            </Link>
            <Link to="/requests" className="px-8 py-4 bg-white text-gray-800 border-2 border-gray-100 rounded-xl font-bold text-lg flex items-center justify-center gap-3 hover:bg-gray-50 transition-all shadow-md">
              Check SOS Calls
            </Link>
          </div>

          <div className="mt-12 flex items-center gap-4 justify-center md:justify-start">
            <div className="flex -space-x-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="w-10 h-10 rounded-full border-2 border-white bg-gray-200 overflow-hidden shadow-sm">
                  <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${i+10}`} alt="user" />
                </div>
              ))}
            </div>
            <p className="text-sm text-gray-500 font-medium">
              Join <span className="text-gray-900 font-bold">2,400+</span> active donors in your area
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="flex-1 relative"
        >
          <div className="relative z-10 rounded-3xl overflow-hidden shadow-2xl transform rotate-1 hover:rotate-0 transition-transform duration-500">
            <img
              src="https://images.unsplash.com/photo-1615461066841-6116ecaabb04?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80"
              alt="Helping hand"
              className="w-full h-auto object-cover"
            />
          </div>
          {/* Decorative floating card */}
          <div className="absolute -bottom-6 -left-6 bg-white p-5 rounded-2xl shadow-xl z-20 animate-bounce-slow max-w-xs border border-gray-50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                <Heart className="w-5 h-5 fill-current" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">Critical SOS Found</p>
                <p className="text-xs text-gray-500">O+ Needed at City Hospital</p>
              </div>
            </div>
          </div>
        </motion.div>
      </header>

      {/* Stats Section */}
      <section className="bg-white py-20 border-y border-gray-50">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { label: 'Lives Saved', value: '15k+', icon: Users },
            { label: 'Donation Blood', value: '8k+', icon: Droplets },
            { label: 'Cert. Hospitals', value: '120+', icon: Shield },
            { label: 'Active Cities', value: '45+', icon: Heart },
          ].map((stat, idx) => (
            <div key={idx} className="text-center p-6 rounded-2xl hover:bg-emerald-50/30 transition-colors group">
              <stat.icon className="w-8 h-8 mx-auto text-emerald-500 mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-3xl font-bold text-gray-900 mb-1">{stat.value}</h3>
              <p className="text-gray-500 font-medium">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer simple */}
      <footer className="py-12 bg-gray-50 text-center border-t border-gray-100">
        <div className="flex items-center gap-2 justify-center mb-6">
          <Droplets className="text-emerald-600 w-6 h-6 fill-current" />
          <span className="text-xl font-bold tracking-tight text-gray-900 text-emerald-600">BloodLife</span>
        </div>
        <p className="text-gray-500 text-sm">© 2026 BloodLife. All rights reserved. Built with ❤️ for humanity.</p>
      </footer>
    </div>
  );
};

export default Landing;
