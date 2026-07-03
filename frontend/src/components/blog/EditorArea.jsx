import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import {
  Bold, Italic, Heading, Code, Link as LinkIcon, Eye, Edit3, Sparkles,
  Search, ShieldAlert, Cpu, Check, AlertCircle, Save, Calendar, Lock, Globe
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const EditorArea = ({ initialData = {}, onSave, isEditing = false }) => {
  const { user } = useAuth();
  const [title, setTitle] = useState(initialData.title || '');
  const [content, setContent] = useState(initialData.content || '');
  const [summary, setSummary] = useState(initialData.summary || '');
  const [category, setCategory] = useState(initialData.category?._id || initialData.category || '');
  const [subCategory, setSubCategory] = useState(initialData.subCategory?._id || initialData.subCategory || '');
  const [tags, setTags] = useState(initialData.tags ? initialData.tags.join(', ') : '');
  const [featuredImage, setFeaturedImage] = useState(initialData.featuredImage || '');
  const [status, setStatus] = useState(initialData.status || 'Draft');
  const [scheduledAt, setScheduledAt] = useState(initialData.scheduledAt ? new Date(initialData.scheduledAt).toISOString().slice(0, 16) : '');
  const [isPrivate, setIsPrivate] = useState(initialData.isPrivate || false);
  const [password, setPassword] = useState('');
  const [isPinned, setIsPinned] = useState(initialData.isPinned || false);

  const [categories, setCategories] = useState([]);
  const [activeTab, setActiveTab] = useState('write'); // 'write' or 'preview'
  const [saveLoading, setSaveLoading] = useState(false);
  const [error, setError] = useState('');
  
  // AI Panel States
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiOutline, setAiOutline] = useState(null);
  const [seoResult, setSeoResult] = useState(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await api.get('/categories');
        setCategories(res.data.data.categories);
      } catch (err) {
        console.error('Failed to load categories');
      }
    };
    fetchCategories();
  }, []);

  // Format Helper: Inserts markdown syntax around user selections
  const insertMarkdown = (syntaxBefore, syntaxAfter = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selection = text.substring(start, end);
    const replacement = syntaxBefore + (selection || 'text') + syntaxAfter;

    setContent(text.substring(0, start) + replacement + text.substring(end));
    
    // Focus back and set selection
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + syntaxBefore.length, start + syntaxBefore.length + (selection || 'text').length);
    }, 10);
  };

  // Basic Markdown to HTML converter for Preview tab
  const renderMarkdown = (text) => {
    if (!text) return '<p class="text-slate-400">Nothing to preview yet. Start writing!</p>';
    let html = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Headings
    html = html.replace(/^### (.*$)/gim, '<h3 class="text-lg font-bold mt-4 mb-2 text-slate-800 dark:text-zinc-200">$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2 class="text-xl font-bold mt-6 mb-3 text-slate-800 dark:text-zinc-200">$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1 class="text-2xl font-bold mt-8 mb-4 text-slate-800 dark:text-zinc-200">$1</h1>');

    // Bold & Italic
    html = html.replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>');
    html = html.replace(/\*(.*)\*/gim, '<em>$1</em>');

    // Code Blocks
    html = html.replace(/```([\s\S]*?)```/gm, '<pre class="bg-slate-100 dark:bg-zinc-800/40 p-4 rounded-lg my-4 overflow-x-auto text-xs font-mono border border-slate-200 dark:border-zinc-800">$1</pre>');
    html = html.replace(/`([^`]+)`/g, '<code class="bg-slate-100 dark:bg-zinc-800/40 px-1.5 py-0.5 rounded text-xs font-mono">$1</code>');

    // Lists
    html = html.replace(/^\s*-\s+(.*)/gim, '<li class="ml-6 list-disc text-sm">$1</li>');

    // Paragraphs & Line Breaks
    html = html.replace(/\n$/gim, '<br />');
    html = html.split('\n\n').map(p => p.trim().startsWith('<h') || p.trim().startsWith('<li') || p.trim().startsWith('<pre') ? p : `<p class="mb-4 text-sm leading-relaxed">${p}</p>`).join('');

    return html;
  };

  // AI Feature triggers
  const handleAIGetOutline = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setError('');
    try {
      const res = await api.post('/ai/outline', { topic: aiPrompt });
      setAiOutline(res.data.data);
      if (res.data.data.title && !title) {
        setTitle(res.data.data.title);
      }
    } catch (err) {
      setError('AI Outline generation failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAIGetDraft = async () => {
    if (!title) {
      setError('Please provide a title before generating a draft.');
      return;
    }
    setAiLoading(true);
    setError('');
    try {
      const outlineText = aiOutline ? aiOutline.outline : aiPrompt;
      const res = await api.post('/ai/draft', { title, outline: outlineText });
      setContent(res.data.data.content);
    } catch (err) {
      setError('AI Draft generation failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAIRewrite = async (style) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end);

    if (!selectedText.trim()) {
      setError('Highlight/Select a block of text in the editor to rewrite.');
      return;
    }

    setAiLoading(true);
    setError('');
    try {
      const res = await api.post('/ai/rewrite', { text: selectedText, style });
      const newText = res.data.data.rewrittenText;
      setContent(content.substring(0, start) + newText + content.substring(end));
    } catch (err) {
      setError('AI Rewrite failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAISEOAudit = async () => {
    if (!content.trim()) {
      setError('Write some content first to audit.');
      return;
    }
    setAiLoading(true);
    setError('');
    try {
      const res = await api.post('/ai/analyze-seo', { title, content });
      setSeoResult(res.data.data);
    } catch (err) {
      setError('SEO analysis failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setError('Title and Content are required.');
      return;
    }
    if (!category) {
      setError('Please choose a Category.');
      return;
    }

    setSaveLoading(true);
    setError('');

    const postData = {
      title,
      content,
      summary,
      category,
      subCategory: subCategory || undefined,
      tags: tags.split(',').map(t => t.trim()).filter(Boolean),
      featuredImage,
      status,
      scheduledAt: status === 'Scheduled' ? scheduledAt : undefined,
      isPrivate,
      password: isPrivate && password ? password : undefined,
      isPinned: ['Admin', 'Editor'].includes(user?.role) ? isPinned : undefined,
    };

    try {
      await onSave(postData);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save blog post.');
    } finally {
      setSaveLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-6">
      
      {/* LEFT SIDE: MAIN EDITOR AREA */}
      <form onSubmit={handleFormSubmit} className="flex-1 space-y-6">
        {error && (
          <div className="flex items-center space-x-2 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 p-4 rounded-xl text-sm border border-red-100 dark:border-red-900/30">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="glass-card p-6 space-y-4">
          <input
            type="text"
            placeholder="Enter a compelling title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full text-2xl font-bold bg-transparent border-b border-slate-200 dark:border-zinc-800 pb-2 focus:outline-none focus:border-primary-500 dark:text-zinc-100"
            required
          />

          {/* Editor Header controls */}
          <div className="flex justify-between items-center border-b border-slate-200 dark:border-zinc-800 pb-2 flex-wrap gap-2">
            
            {/* Markdown shortcuts */}
            <div className="flex items-center space-x-1 bg-slate-100/50 dark:bg-zinc-800/20 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => insertMarkdown('**', '**')}
                className="p-1.5 hover:bg-white dark:hover:bg-zinc-800 rounded transition-colors"
                title="Bold"
              >
                <Bold className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => insertMarkdown('*', '*')}
                className="p-1.5 hover:bg-white dark:hover:bg-zinc-800 rounded transition-colors"
                title="Italic"
              >
                <Italic className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => insertMarkdown('## ')}
                className="p-1.5 hover:bg-white dark:hover:bg-zinc-800 rounded transition-colors"
                title="Heading"
              >
                <Heading className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => insertMarkdown('```\n', '\n```')}
                className="p-1.5 hover:bg-white dark:hover:bg-zinc-800 rounded transition-colors"
                title="Code block"
              >
                <Code className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => insertMarkdown('[', '](url)')}
                className="p-1.5 hover:bg-white dark:hover:bg-zinc-800 rounded transition-colors"
                title="Link"
              >
                <LinkIcon className="w-4 h-4" />
              </button>
            </div>

            {/* Toggle write/preview */}
            <div className="flex items-center space-x-2 bg-slate-100/50 dark:bg-zinc-800/20 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveTab('write')}
                className={`flex items-center space-x-1 px-3 py-1 rounded text-xs font-medium transition-all ${
                  activeTab === 'write'
                    ? 'bg-white dark:bg-zinc-800 shadow-sm text-primary-600 dark:text-primary-400'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Write</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                className={`flex items-center space-x-1 px-3 py-1 rounded text-xs font-medium transition-all ${
                  activeTab === 'preview'
                    ? 'bg-white dark:bg-zinc-800 shadow-sm text-primary-600 dark:text-primary-400'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>
            </div>

            {/* Toggle AI panel */}
            <button
              type="button"
              onClick={() => setAiPanelOpen(!aiPanelOpen)}
              className="flex items-center space-x-1.5 px-3 py-1 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg text-xs font-medium shadow-md shadow-indigo-500/10"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Companion</span>
            </button>
          </div>

          {/* Editor Input / Preview View */}
          {activeTab === 'write' ? (
            <div className="relative">
              <textarea
                ref={textareaRef}
                placeholder="Unleash your thoughts using Markdown format..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full min-h-[450px] bg-transparent border-0 resize-y focus:outline-none dark:text-zinc-100 text-sm font-sans"
              />
              <div className="absolute bottom-2 right-2 text-xs text-slate-400">
                {content.split(/\s+/).filter(Boolean).length} words
              </div>
            </div>
          ) : (
            <div
              className="prose dark:prose-invert max-w-none min-h-[450px] overflow-y-auto px-2"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
            />
          )}
        </div>
      </form>

      {/* RIGHT SIDE: SETTINGS & PUBLISHING & AI */}
      <div className="w-full lg:w-80 space-y-6">
        
        {/* PUBLISHING PANEL */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="font-bold text-slate-800 dark:text-zinc-200 flex items-center space-x-2">
            <Save className="w-4 h-4 text-primary-500" />
            <span>Publishing Console</span>
          </h3>

          {/* Status Select */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500 dark:text-zinc-400">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-1.5 border rounded-lg bg-slate-50/50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-xs focus:outline-none"
            >
              <option value="Draft">Draft</option>
              <option value="Published">Publish Now</option>
              <option value="Scheduled">Schedule Later</option>
              <option value="Archived">Archive</option>
            </select>
          </div>

          {/* Scheduled Date */}
          {status === 'Scheduled' && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-500 dark:text-zinc-400 flex items-center space-x-1">
                <Calendar className="w-3.5 h-3.5 text-primary-500" />
                <span>Publication Date & Time</span>
              </label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full px-3 py-1.5 border rounded-lg bg-slate-50/50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-xs focus:outline-none"
                required
              />
            </div>
          )}

          {/* Privacy settings */}
          <div className="border-t border-slate-100 dark:border-zinc-800/60 pt-3 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-500 dark:text-zinc-400 flex items-center space-x-1">
                {isPrivate ? <Lock className="w-3.5 h-3.5 text-red-500" /> : <Globe className="w-3.5 h-3.5 text-emerald-500" />}
                <span>Private / Password protected</span>
              </label>
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="w-4 h-4 rounded text-primary-600 focus:ring-primary-500 border-slate-300 dark:border-zinc-800"
              />
            </div>

            {isPrivate && (
              <input
                type="password"
                placeholder="Enter access password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-1.5 border rounded-lg bg-slate-50/50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-xs focus:outline-none"
              />
            )}

            {/* Pin Post (Admin/Editor Only) */}
            {['Admin', 'Editor'].includes(user?.role) && (
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-500 dark:text-zinc-400">Pin Article to Top</label>
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="w-4 h-4 rounded text-primary-600 focus:ring-primary-500 border-slate-300 dark:border-zinc-800"
                />
              </div>
            )}
          </div>

          <button
            onClick={handleFormSubmit}
            disabled={saveLoading}
            className="w-full flex items-center justify-center space-x-2 py-2 rounded-xl text-white bg-primary-600 hover:bg-primary-700 transition-all font-medium text-xs shadow-lg shadow-primary-500/10"
          >
            <span>{saveLoading ? 'Saving changes...' : isEditing ? 'Update Article' : 'Publish / Save'}</span>
          </button>
        </div>

        {/* METADATA SETTINGS PANEL */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="font-bold text-slate-800 dark:text-zinc-200">Article Details</h3>

          {/* Categories */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500 dark:text-zinc-400">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-1.5 border rounded-lg bg-slate-50/50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-xs focus:outline-none"
              required
            >
              <option value="">Select a category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tags */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500 dark:text-zinc-400">Tags (comma-separated)</label>
            <input
              type="text"
              placeholder="e.g. react, node, ai"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full px-3 py-1.5 border rounded-lg bg-slate-50/50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-xs focus:outline-none"
            />
          </div>

          {/* Featured Image */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500 dark:text-zinc-400">Featured Image URL</label>
            <input
              type="text"
              placeholder="https://example.com/image.png"
              value={featuredImage}
              onChange={(e) => setFeaturedImage(e.target.value)}
              className="w-full px-3 py-1.5 border rounded-lg bg-slate-50/50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-xs focus:outline-none"
            />
          </div>

          {/* Summary */}
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-slate-500 dark:text-zinc-400">Short Summary</label>
            </div>
            <textarea
              placeholder="Short description for card previews..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full h-20 px-3 py-1.5 border rounded-lg bg-slate-50/50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-xs resize-none focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* COLLAPSIBLE SIDEBAR AI COMPANION PANEL */}
      <AnimatePresence>
        {aiPanelOpen && (
          <>
            {/* Modal backdrop for mobile */}
            <div className="fixed inset-0 bg-black/10 z-30 lg:hidden" onClick={() => setAiPanelOpen(false)}></div>
            <motion.div
              initial={{ x: 300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 300, opacity: 0 }}
              className="fixed lg:static right-0 top-0 h-full lg:h-auto w-80 bg-white dark:bg-zinc-900 border-l border-slate-200 dark:border-zinc-800 z-40 p-6 space-y-6 overflow-y-auto lg:rounded-2xl lg:border"
            >
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-slate-800 dark:text-zinc-200 flex items-center space-x-2">
                  <Sparkles className="w-5 h-5 text-indigo-500 animate-spin-slow" />
                  <span>AI Writing Assistant</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setAiPanelOpen(false)}
                  className="text-xs text-slate-400 hover:text-slate-600 lg:hidden"
                >
                  Close
                </button>
              </div>

              {/* Prompt field */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500">Topic Prompt</label>
                <textarea
                  placeholder="e.g. Build a secure Mongoose schema with index..."
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  className="w-full h-20 px-3 py-1.5 border rounded-lg bg-slate-50/50 dark:bg-zinc-950 border-slate-200 dark:border-zinc-800 text-xs resize-none focus:outline-none"
                />
                
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleAIGetOutline}
                    disabled={aiLoading}
                    className="py-1 px-2 border border-slate-200 dark:border-zinc-800 hover:border-indigo-500 rounded-lg text-xs font-medium transition-all"
                  >
                    Get Outline
                  </button>
                  <button
                    type="button"
                    onClick={handleAIGetDraft}
                    disabled={aiLoading}
                    className="py-1 px-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-medium transition-all"
                  >
                    Draft Blog
                  </button>
                </div>
              </div>

              {/* Selection helper */}
              <div className="border-t border-slate-100 dark:border-zinc-800 pt-4 space-y-2">
                <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 flex items-center space-x-1">
                  <Cpu className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Highlighted Text Actions</span>
                </p>
                <p className="text-[10px] text-slate-400">Select text in the left writing editor first.</p>
                
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleAIRewrite('grammar')}
                    disabled={aiLoading}
                    className="py-1 text-[10px] bg-slate-50 hover:bg-slate-100 dark:bg-zinc-800/40 dark:hover:bg-zinc-800 rounded border border-slate-100 dark:border-zinc-800 font-medium"
                  >
                    Fix Grammar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAIRewrite('professional')}
                    disabled={aiLoading}
                    className="py-1 text-[10px] bg-slate-50 hover:bg-slate-100 dark:bg-zinc-800/40 dark:hover:bg-zinc-800 rounded border border-slate-100 dark:border-zinc-800 font-medium"
                  >
                    Professional
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAIRewrite('shorten')}
                    disabled={aiLoading}
                    className="py-1 text-[10px] bg-slate-50 hover:bg-slate-100 dark:bg-zinc-800/40 dark:hover:bg-zinc-800 rounded border border-slate-100 dark:border-zinc-800 font-medium"
                  >
                    Shorten Text
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAIRewrite('expand')}
                    disabled={aiLoading}
                    className="py-1 text-[10px] bg-slate-50 hover:bg-slate-100 dark:bg-zinc-800/40 dark:hover:bg-zinc-800 rounded border border-slate-100 dark:border-zinc-800 font-medium"
                  >
                    Expand details
                  </button>
                </div>
              </div>

              {/* SEO Analysis */}
              <div className="border-t border-slate-100 dark:border-zinc-800 pt-4 space-y-4">
                <div className="flex justify-between items-center">
                  <p className="text-xs font-bold text-slate-500 dark:text-zinc-400">SEO & Quality Audit</p>
                  <button
                    type="button"
                    onClick={handleAISEOAudit}
                    disabled={aiLoading}
                    className="text-[10px] font-semibold text-primary-600 hover:underline"
                  >
                    Run Audit
                  </button>
                </div>

                {aiLoading && (
                  <div className="flex items-center justify-center py-4">
                    <div className="w-5 h-5 border-2 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                  </div>
                )}

                {seoResult && (
                  <div className="space-y-3 bg-slate-50/50 dark:bg-zinc-950/40 p-3 rounded-lg border border-slate-100 dark:border-zinc-850">
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-white dark:bg-zinc-900 p-1.5 rounded border border-slate-100 dark:border-zinc-800">
                        <p className="text-lg font-bold text-indigo-500">{seoResult.contentScore}%</p>
                        <p className="text-[9px] text-slate-400 uppercase">Content</p>
                      </div>
                      <div className="bg-white dark:bg-zinc-900 p-1.5 rounded border border-slate-100 dark:border-zinc-800">
                        <p className="text-lg font-bold text-emerald-500">{seoResult.readabilityScore}%</p>
                        <p className="text-[9px] text-slate-400 uppercase">Reading</p>
                      </div>
                      <div className="bg-white dark:bg-zinc-900 p-1.5 rounded border border-slate-100 dark:border-zinc-800">
                        <p className={`text-lg font-bold ${seoResult.toxicityScore > 10 ? 'text-red-500' : 'text-slate-500'}`}>
                          {seoResult.toxicityScore > 10 ? 'Flag' : 'Safe'}
                        </p>
                        <p className="text-[9px] text-slate-400 uppercase">Toxic</p>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Keywords suggestions</p>
                      <div className="flex flex-wrap gap-1">
                        {seoResult.keywords?.map((k, i) => (
                          <span key={i} className="px-1.5 py-0.5 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded text-[9px] font-medium">
                            #{k}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1 text-[10px]">
                      <p className="font-bold text-slate-500 uppercase">SEO Recommendations</p>
                      <ul className="list-disc pl-3 text-slate-600 dark:text-zinc-400 space-y-0.5">
                        {seoResult.seoSuggestions?.map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default EditorArea;
