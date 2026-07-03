import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Feather, Send, Check } from 'lucide-react';

const Footer = () => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email.trim()) {
      // Simulate subscribing
      setSubscribed(true);
      setEmail('');
      setTimeout(() => setSubscribed(false), 5000);
    }
  };

  return (
    <footer className="w-full mt-20 border-t border-slate-200 dark:border-zinc-800 bg-white/40 dark:bg-zinc-950/40 backdrop-blur-md py-12 px-6">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
        
        {/* Branding Column */}
        <div className="space-y-4">
          <Link to="/" className="flex items-center space-x-2 text-xl font-bold tracking-tight bg-gradient-to-r from-primary-600 to-indigo-600 dark:from-primary-400 dark:to-indigo-400 bg-clip-text text-transparent">
            <Feather className="w-5 h-5 text-primary-500" />
            <span>Blogger</span>
          </Link>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            A premium full-stack blogging platform with advanced artificial intelligence assistant integrations and granular metrics analytics.
          </p>
          <p className="text-xs text-slate-400 dark:text-zinc-500">
            &copy; {new Date().getFullYear()} Blogger Inc. All rights reserved.
          </p>
        </div>

        {/* Quick Links Column */}
        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 uppercase tracking-wider mb-4">Platform</h4>
          <ul className="space-y-2.5">
            <li>
              <Link to="/" className="text-sm text-slate-500 dark:text-zinc-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Explore Blogs</Link>
            </li>
            <li>
              <Link to="/about" className="text-sm text-slate-500 dark:text-zinc-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">About Us</Link>
            </li>
            <li>
              <Link to="/contact" className="text-sm text-slate-500 dark:text-zinc-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Contact</Link>
            </li>
            <li>
              <Link to="/faq" className="text-sm text-slate-500 dark:text-zinc-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Help & FAQ</Link>
            </li>
          </ul>
        </div>

        {/* Product Info Column */}
        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 uppercase tracking-wider mb-4">Product</h4>
          <ul className="space-y-2.5">
            <li>
              <Link to="/roadmap" className="text-sm text-slate-500 dark:text-zinc-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Roadmap</Link>
            </li>
            <li>
              <Link to="/changelog" className="text-sm text-slate-500 dark:text-zinc-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Changelog</Link>
            </li>
            <li>
              <Link to="/privacy" className="text-sm text-slate-500 dark:text-zinc-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Privacy Policy</Link>
            </li>
            <li>
              <Link to="/terms" className="text-sm text-slate-500 dark:text-zinc-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Terms of Service</Link>
            </li>
          </ul>
        </div>

        {/* Newsletter Column */}
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 uppercase tracking-wider mb-4">Newsletter</h4>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Subscribe to receive regular updates, trending content recommendations, and new platform features.
          </p>

          <form onSubmit={handleSubscribe} className="flex items-center relative">
            <input
              type="email"
              required
              placeholder="Your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 text-sm rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 dark:text-zinc-200"
            />
            <button
              type="submit"
              className="absolute right-1 p-1.5 rounded-md bg-primary-600 hover:bg-primary-700 text-white transition-colors"
            >
              {subscribed ? <Check className="w-4 h-4" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
          {subscribed && (
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Thanks for subscribing! Check your inbox soon.
            </p>
          )}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
