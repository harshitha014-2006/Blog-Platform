import React, { useState } from 'react';
import { HelpCircle, ChevronDown, Send, Check, ShieldAlert, Sparkles, Milestone } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// ==========================================
// 1. ABOUT PAGE
// ==========================================
export const About = () => (
  <div className="max-w-4xl mx-auto py-12 px-4 space-y-8">
    <div className="text-center space-y-3">
      <h1 className="text-4xl font-extrabold tracking-tight text-slate-800 dark:text-zinc-100">
        About Blogger
      </h1>
      <p className="text-lg text-slate-500 dark:text-zinc-400 max-w-2xl mx-auto">
        A next-generation writing space leveraging cutting-edge Artificial Intelligence to empower creators and readers.
      </p>
    </div>

    <div className="glass-card p-8 space-y-6">
      <h2 className="text-2xl font-bold text-slate-800 dark:text-zinc-200">Our Vision</h2>
      <p className="text-sm text-slate-600 dark:text-zinc-450 leading-relaxed">
        We believe that writing is the ultimate form of thinking. Blogger is designed to remove cognitive friction from the editorial process, offering a dual markdown text environment, interactive nested discussion channels, real-time analytics dashboards, and custom Google Gemini-AI co-pilots that optimize formatting, suggest outlines, and audit SEO.
      </p>
      <p className="text-sm text-slate-600 dark:text-zinc-450 leading-relaxed">
        Blogger represents an enterprise-level SaaS product with robust cookie-refresh JWT authentication, Role-Based Access Control, rate limiters, database sweep schedulers, and detailed activity logging.
      </p>
    </div>
  </div>
);

// ==========================================
// 2. Help/FAQ PAGE (with accordions)
// ==========================================
export const FAQ = () => {
  const [openIdx, setOpenIdx] = useState(null);

  const faqs = [
    { q: 'How does the AI Assistant work?', a: 'Blogger integrates the Gemini API. While drafting articles, you can input a topic prompt to generate outlines, ask the AI to write a full draft, or select a block of text in the editor to instantly improve grammar, translate languages, or perform detailed SEO keyword audits.' },
    { q: 'What are the user roles on the platform?', a: 'We support four granular roles: Admin (complete site, role, log, and backup management), Editor (category management and global post moderation), Author (write, edit, schedule, and restore version histories of posts), and Reader (read, like, follow, bookmark, and nested comment commenting).' },
    { q: 'How does article version control work?', a: 'Every time you modify the title or content of an existing post, our server automatically archives the previous state in our version history collection. You can inspect historic states and restore the blog back to any specific historic version at any time.' },
    { q: 'Is there support for scheduled publishing?', a: 'Yes. By changing an article status to "Schedule Later" and selecting a publication date, the post remains private. Our background scheduler sweeps the database every 60 seconds, releasing articles automatically when their publication time arrives.' }
  ];

  return (
    <div className="max-w-3xl mx-auto py-12 px-4 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-extrabold tracking-tight text-slate-800 dark:text-zinc-100">Help & FAQ</h1>
        <p className="text-sm text-slate-500">Find answers to commonly asked questions about the platform.</p>
      </div>

      <div className="space-y-4">
        {faqs.map((faq, idx) => (
          <div key={idx} className="glass-card overflow-hidden">
            <button
              onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
              className="w-full flex items-center justify-between p-5 text-left font-bold text-sm text-slate-700 dark:text-zinc-350 hover:bg-slate-50/40"
            >
              <span>{faq.q}</span>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${openIdx === idx ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {openIdx === idx && (
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: 'auto' }}
                  exit={{ height: 0 }}
                  className="overflow-hidden"
                >
                  <p className="p-5 pt-0 text-xs text-slate-500 dark:text-zinc-400 leading-relaxed border-t border-slate-100/50 dark:border-zinc-800/40">
                    {faq.a}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
};

// ==========================================
// 3. CONTACT PAGE
// ==========================================
export const Contact = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (email && message) {
      setSuccess(true);
      setEmail('');
      setMessage('');
      setTimeout(() => setSuccess(false), 5000);
    }
  };

  return (
    <div className="max-w-md mx-auto py-12 px-4 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-800 dark:text-zinc-100">Contact Us</h1>
        <p className="text-sm text-slate-500">Reach out to our team for feedback or technical support.</p>
      </div>

      <div className="glass-card p-6 space-y-4">
        {success && (
          <div className="flex items-center space-x-2 bg-emerald-50 text-emerald-600 p-3 rounded-lg text-xs border border-emerald-100">
            <Check className="w-4 h-4 flex-shrink-0" />
            <span>Thank you! Your feedback has been received.</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3 py-2 border rounded-xl bg-slate-100/40 border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Message</label>
            <textarea
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your message details..."
              className="w-full h-32 px-3 py-2 border rounded-xl bg-slate-100/40 border-slate-200 text-xs resize-none focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center space-x-2 py-2 rounded-xl text-white bg-primary-600 hover:bg-primary-700 transition-all font-medium text-xs shadow-md"
          >
            <span>Send Message</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};

// ==========================================
// 4. ROADMAP PAGE
// ==========================================
export const Roadmap = () => (
  <div className="max-w-3xl mx-auto py-12 px-4 space-y-8">
    <div className="text-center space-y-2">
      <h1 className="text-4xl font-extrabold tracking-tight text-slate-800 dark:text-zinc-100">Product Roadmap</h1>
      <p className="text-sm text-slate-500">Take a look at our upcoming platform features and product timeline.</p>
    </div>

    <div className="space-y-6">
      {[
        { quarter: 'Q3 2026', title: 'AI Recommendation Feed v2', desc: 'Implement collaborative filtering vectors to suggest custom readings to users based on history.', status: 'In Progress' },
        { quarter: 'Q4 2026', title: 'Live Editing Collaborations', desc: 'Support collaborative rich text editing using WebSockets for multi-author editorial teams.', status: 'Planned' },
        { quarter: 'Q1 2027', title: 'Platform Monetization Engine', desc: 'Incorporate Stripe integration for password-protected paid memberships and ad-networks.', status: 'Planned' }
      ].map((milestone, idx) => (
        <div key={idx} className="glass-card p-6 flex flex-col md:flex-row gap-4 items-start justify-between border border-slate-100/50">
          <div className="space-y-1.5">
            <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[10px] font-bold uppercase">{milestone.quarter}</span>
            <h3 className="font-bold text-sm text-slate-800 dark:text-zinc-200">{milestone.title}</h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">{milestone.desc}</p>
          </div>
          <span className="px-2.5 py-0.5 border border-slate-200 rounded-full text-[10px] text-slate-500 font-semibold flex-shrink-0">
            {milestone.status}
          </span>
        </div>
      ))}
    </div>
  </div>
);

// ==========================================
// 5. CHANGELOG PAGE
// ==========================================
export const Changelog = () => (
  <div className="max-w-3xl mx-auto py-12 px-4 space-y-8">
    <div className="text-center space-y-2">
      <h1 className="text-4xl font-extrabold tracking-tight text-slate-800 dark:text-zinc-100">Changelog</h1>
      <p className="text-sm text-slate-500">Stay up to date with product releases and platform updates.</p>
    </div>

    <div className="space-y-6">
      {[
        { ver: 'v1.0.0', date: 'July 2026', title: 'Product Launch', changes: ['Dual Markdown & Preview Editor integration.', 'Secure Cookie-Refresh JWT Authentication.', 'Granular Role-Based Access Control (Admin, Editor, Author, Reader).', 'Google Gemini-AI co-pilot assistant APIs.', 'Nested comments lazy-loaded discussion thread.', 'Audit logging trails and post scheduling.'] }
      ].map((log, idx) => (
        <div key={idx} className="glass-card p-6 space-y-3">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <h3 className="font-bold text-slate-800 dark:text-zinc-200 flex items-center space-x-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>{log.ver} - {log.title}</span>
            </h3>
            <span className="text-xs text-slate-400">{log.date}</span>
          </div>
          <ul className="list-disc pl-5 text-xs text-slate-500 space-y-1">
            {log.changes.map((c, i) => <li key={i}>{c}</li>)}
          </ul>
        </div>
      ))}
    </div>
  </div>
);

// ==========================================
// 6. PRIVACY POLICY
// ==========================================
export const PrivacyPolicy = () => (
  <div className="max-w-3xl mx-auto py-12 px-4 space-y-6">
    <h1 className="text-3xl font-extrabold tracking-tight text-slate-800 dark:text-zinc-100">Privacy Policy</h1>
    <div className="glass-card p-8 text-xs text-slate-500 space-y-4 leading-relaxed">
      <p>Last updated: July 2026</p>
      <p>We respect your privacy. In this document, we outline how we handle personal details, logs, and cookie preferences.</p>
      <h3 className="font-bold text-slate-700 dark:text-zinc-300">1. Data We Collect</h3>
      <p>We collect email address, usernames, hashed passwords, and details you populate in your profiles (bio, social handles, uploaded avatar images). System audit logs are captured to record security events (failed logins, profile changes) for compliance.</p>
      <h3 className="font-bold text-slate-700 dark:text-zinc-300">2. Cookies and Security</h3>
      <p>We utilize secure, HttpOnly, SameSite cookies to store cryptographic session rotation tokens (Refresh Tokens). No analytical tracking tags are placed without explicit cookie consent.</p>
    </div>
  </div>
);

// ==========================================
// 7. TERMS OF SERVICE
// ==========================================
export const Terms = () => (
  <div className="max-w-3xl mx-auto py-12 px-4 space-y-6">
    <h1 className="text-3xl font-extrabold tracking-tight text-slate-800 dark:text-zinc-100">Terms of Service</h1>
    <div className="glass-card p-8 text-xs text-slate-500 space-y-4 leading-relaxed">
      <p>Last updated: July 2026</p>
      <p>Welcome to Blogger. By using our platform services, you agree to these legal terms.</p>
      <h3 className="font-bold text-slate-700 dark:text-zinc-300">1. Content Ownership</h3>
      <p>Authors preserve complete intellectual property ownership of their written articles. Blogger does not claim rights on user articles. You represent that your posts do not infringe third-party copy-rights.</p>
      <h3 className="font-bold text-slate-700 dark:text-zinc-300">2. Acceptable Conduct</h3>
      <p>Hate speech, spamming nested comments, executing automated vulnerability queries, or posting toxic content is strictly prohibited. AI moderation scripts and reported comment resolutions will result in account bans.</p>
    </div>
  </div>
);
