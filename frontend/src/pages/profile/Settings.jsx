import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import Sidebar from '../../components/common/Sidebar';
import { User as UserIcon, Mail, Lock, Settings as SettingsIcon, Shield, Image, Check, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

const Settings = () => {
  const { user, updateUser } = useAuth();

  // Form states
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.profile?.bio || '');
  const [skills, setSkills] = useState(user?.profile?.skills ? user.profile.skills.join(', ') : '');
  const [github, setGithub] = useState(user?.profile?.socialLinks?.github || '');
  const [twitter, setTwitter] = useState(user?.profile?.socialLinks?.twitter || '');
  
  // Settings states
  const [likesNotif, setLikesNotif] = useState(user?.notificationSettings?.likes ?? true);
  const [commentsNotif, setCommentsNotif] = useState(user?.notificationSettings?.comments ?? true);
  const [profilePublic, setProfilePublic] = useState(user?.privacySettings?.profilePublic ?? true);

  // File uploads
  const [avatarFile, setAvatarFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('bio', bio);
      formData.append('skills', JSON.stringify(skills.split(',').map(s => s.trim()).filter(Boolean)));
      
      const socialLinks = { github, twitter };
      formData.append('socialLinks', JSON.stringify(socialLinks));

      const notificationSettings = { likes: likesNotif, comments: commentsNotif };
      formData.append('notificationSettings', JSON.stringify(notificationSettings));

      const privacySettings = { profilePublic };
      formData.append('privacySettings', JSON.stringify(privacySettings));

      if (avatarFile) {
        formData.append('avatar', avatarFile);
      }
      if (coverFile) {
        formData.append('coverPhoto', coverFile);
      }

      const res = await api.put('/users/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      updateUser(res.data.data.user);
      setSuccess('Profile settings successfully updated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update settings.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 md:px-8">
      <div className="flex flex-col md:flex-row gap-8">
        
        {/* Workspace Navigation Sidebar */}
        <Sidebar />

        {/* SETTINGS MODULE */}
        <div className="flex-1 space-y-6">
          <div className="border-b border-slate-200 dark:border-zinc-800 pb-4">
            <h1 className="text-2xl font-bold text-slate-800 dark:text-zinc-100 flex items-center space-x-2">
              <SettingsIcon className="w-6 h-6 text-primary-500" />
              <span>Profile Settings</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Customize your profile details, notifications, and privacy options.
            </p>
          </div>

          {error && (
            <div className="flex items-center space-x-2 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 p-3 rounded-lg text-xs">
              <AlertCircle className="w-4 h-4" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-center space-x-2 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 p-3 rounded-lg text-xs">
              <Check className="w-4 h-4" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-6">
            
            {/* 1. PROFILE DETAILS */}
            <div className="glass-card p-6 space-y-4">
              <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-200">Personal Details</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-1.5 border rounded-lg bg-slate-50/50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-xs focus:outline-none"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Skills (comma-separated)</label>
                  <input
                    type="text"
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    className="w-full px-3 py-1.5 border rounded-lg bg-slate-50/50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-xs focus:outline-none"
                    placeholder="e.g. React, Node, Python"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-500">Bio</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full h-24 px-3 py-1.5 border rounded-lg bg-slate-50/50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-xs resize-none focus:outline-none"
                  placeholder="Tell us about yourself..."
                />
              </div>

              {/* Social links */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Github Profile</label>
                  <input
                    type="text"
                    value={github}
                    onChange={(e) => setGithub(e.target.value)}
                    className="w-full px-3 py-1.5 border rounded-lg bg-slate-50/50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-xs focus:outline-none"
                    placeholder="Username"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Twitter Profile</label>
                  <input
                    type="text"
                    value={twitter}
                    onChange={(e) => setTwitter(e.target.value)}
                    className="w-full px-3 py-1.5 border rounded-lg bg-slate-50/50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-xs focus:outline-none"
                    placeholder="Username"
                  />
                </div>
              </div>
            </div>

            {/* 2. PICTURES UPLOADER */}
            <div className="glass-card p-6 space-y-4">
              <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-200">Profile Media</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Avatar file */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-500 flex items-center space-x-1.5">
                    <Image className="w-3.5 h-3.5 text-primary-500" />
                    <span>Avatar Picture</span>
                  </label>
                  <div className="flex items-center space-x-3">
                    <img
                      src={avatarFile ? URL.createObjectURL(avatarFile) : user?.profile?.avatar || 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png'}
                      alt="avatar preview"
                      className="w-12 h-12 rounded-full object-cover border"
                    />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setAvatarFile(e.target.files[0])}
                      className="text-xs text-slate-400 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-[10px] file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                    />
                  </div>
                </div>

                {/* Cover File */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-500 flex items-center space-x-1.5">
                    <Image className="w-3.5 h-3.5 text-primary-500" />
                    <span>Cover Photo</span>
                  </label>
                  <div className="flex items-center space-x-3">
                    {user?.profile?.coverPhoto || coverFile ? (
                      <div className="w-16 h-10 rounded border overflow-hidden">
                        <img
                          src={coverFile ? URL.createObjectURL(coverFile) : user.profile.coverPhoto}
                          alt="cover preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-16 h-10 bg-slate-100 rounded border"></div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setCoverFile(e.target.files[0])}
                      className="text-xs text-slate-400 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-[10px] file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                    />
                  </div>
                </div>

              </div>
            </div>

            {/* 3. SETTINGS & PRIVACY */}
            <div className="glass-card p-6 space-y-4">
              <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-200">System Preferences</h3>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-700 dark:text-zinc-300">Like Notifications</p>
                    <p className="text-[10px] text-slate-400">Receive alerts when readers like your articles.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={likesNotif}
                    onChange={(e) => setLikesNotif(e.target.checked)}
                    className="w-4 h-4 text-primary-600 rounded"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-700 dark:text-zinc-300">Comment Notifications</p>
                    <p className="text-[10px] text-slate-400">Receive alerts when readers comment on your articles.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={commentsNotif}
                    onChange={(e) => setCommentsNotif(e.target.checked)}
                    className="w-4 h-4 text-primary-600 rounded"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 dark:border-zinc-800 pt-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-700 dark:text-zinc-300 flex items-center space-x-1">
                      <Shield className="w-3.5 h-3.5 text-primary-500" />
                      <span>Public Profile</span>
                    </p>
                    <p className="text-[10px] text-slate-400">Make your profile details visible to guests.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={profilePublic}
                    onChange={(e) => setProfilePublic(e.target.checked)}
                    className="w-4 h-4 text-primary-600 rounded"
                  />
                </div>
              </div>
            </div>

            {/* Submit */}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold shadow-md active:scale-95 transition-all"
              >
                {loading ? 'Saving adjustments...' : 'Save Settings'}
              </button>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
};

export default Settings;
