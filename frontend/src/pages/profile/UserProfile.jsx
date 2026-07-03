import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { Calendar, Eye, Heart, Github, Twitter, Globe, BookOpen } from 'lucide-react';
import { motion } from 'framer-motion';

const UserProfile = () => {
  const { username } = useParams();
  const { user: currentUser, isAuthenticated } = useAuth();
  const [profileUser, setProfileUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isFollowing, setIsFollowing] = useState(false);

  useEffect(() => {
    fetchProfileData();
  }, [username]);

  const fetchProfileData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/users/profile/${username}`);
      const uData = res.data.data.user;
      setProfileUser(uData);

      if (currentUser) {
        setIsFollowing(uData.followers?.some(f => f._id === currentUser._id || f === currentUser._id));
      }

      // Fetch author articles
      const postRes = await api.get('/posts', { params: { author: username } });
      setPosts(postRes.data.data.posts);
    } catch (err) {
      setError('User profile not found.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFollow = async () => {
    if (!isAuthenticated) return;
    try {
      const res = await api.post(`/users/follow/${profileUser._id}`);
      setIsFollowing(res.data.following);
      
      // Update followers count locally
      setProfileUser(prev => ({
        ...prev,
        followers: res.data.following
          ? [...prev.followers, currentUser]
          : prev.followers.filter(f => f._id !== currentUser._id)
      }));
    } catch (err) {
      console.error('Failed to follow user');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !profileUser) {
    return (
      <div className="text-center py-20">
        <p className="text-red-500 font-bold text-xl">{error || 'Profile not found.'}</p>
        <Link to="/" className="text-primary-600 hover:underline inline-block mt-4 text-xs font-semibold">
          Back to home
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 md:px-8 space-y-8">
      
      {/* Profile Header Cards */}
      <div className="glass-card overflow-hidden shadow-lg">
        {/* Cover Photo */}
        <div className="w-full h-40 bg-gradient-to-r from-primary-500/20 to-indigo-500/20 relative">
          {profileUser.profile?.coverPhoto && (
            <img
              src={profileUser.profile.coverPhoto}
              alt="cover"
              className="w-full h-full object-cover"
            />
          )}
        </div>

        {/* User profile layout details */}
        <div className="p-6 relative flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 -mt-10 sm:-mt-16">
          <div className="flex flex-col sm:flex-row items-center sm:items-end space-y-3 sm:space-y-0 sm:space-x-4">
            <img
              src={profileUser.profile?.avatar || 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png'}
              alt={profileUser.name}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-white dark:border-zinc-950 object-cover shadow-md relative z-10 bg-white"
            />
            
            <div className="text-center sm:text-left space-y-1">
              <h1 className="text-2xl font-black text-slate-800 dark:text-zinc-100">{profileUser.name}</h1>
              <p className="text-xs text-slate-400">@{profileUser.username} &bull; {profileUser.role}</p>
              
              <div className="flex items-center space-x-3 text-xs text-slate-500 dark:text-zinc-400 pt-1 justify-center sm:justify-start">
                <span><strong>{profileUser.followers?.length || 0}</strong> Followers</span>
                <span><strong>{profileUser.following?.length || 0}</strong> Following</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center space-x-3">
            {profileUser.profile?.socialLinks?.github && (
              <a href={`https://github.com/${profileUser.profile.socialLinks.github}`} target="_blank" rel="noopener noreferrer" className="p-2 border rounded-full hover:bg-slate-50">
                <Github className="w-4 h-4 text-slate-600 dark:text-zinc-400" />
              </a>
            )}
            {profileUser.profile?.socialLinks?.twitter && (
              <a href={`https://twitter.com/${profileUser.profile.socialLinks.twitter}`} target="_blank" rel="noopener noreferrer" className="p-2 border rounded-full hover:bg-slate-50">
                <Twitter className="w-4 h-4 text-slate-600 dark:text-zinc-400" />
              </a>
            )}

            {/* Follow action */}
            {currentUser && currentUser._id !== profileUser._id && (
              <button
                onClick={handleToggleFollow}
                className={`px-6 py-2 rounded-full text-xs font-bold shadow-md transition-all ${
                  isFollowing
                    ? 'border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-50'
                    : 'bg-primary-600 text-white hover:bg-primary-700'
                }`}
              >
                {isFollowing ? 'Following' : 'Follow'}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN: BIO & SKILLS */}
        <div className="space-y-6">
          <div className="glass-card p-6 space-y-4">
            <h3 className="font-bold text-slate-800 dark:text-zinc-200">About Author</h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              {profileUser.profile?.bio || 'No biography written yet.'}
            </p>
          </div>

          {profileUser.profile?.skills && profileUser.profile.skills.length > 0 && (
            <div className="glass-card p-6 space-y-4">
              <h3 className="font-bold text-slate-800 dark:text-zinc-200">Expertise</h3>
              <div className="flex flex-wrap gap-1.5">
                {profileUser.profile.skills.map((s) => (
                  <span key={s} className="px-2 py-1 bg-slate-100 dark:bg-zinc-900 border dark:border-zinc-800 rounded-lg text-xs text-slate-600 dark:text-zinc-400">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: BLOG POSTS LIST */}
        <div className="md:col-span-2 space-y-6">
          <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-widest">Articles Published</h3>

          {posts.length === 0 ? (
            <div className="glass-card p-12 text-center text-slate-400 text-sm">
              <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <span>This user hasn't published any articles yet.</span>
            </div>
          ) : (
            posts.map((post) => (
              <motion.div
                key={post._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-6 space-y-3 hover:shadow-lg transition-all border border-slate-150/40"
              >
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-bold text-primary-600">{post.category?.name}</span>
                  <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                </div>

                <Link to={`/blog/${post.slug}`} className="block">
                  <h4 className="text-lg font-bold text-slate-800 dark:text-zinc-200 hover:text-primary-600 transition-colors">
                    {post.title}
                  </h4>
                </Link>
                <p className="text-xs text-slate-500 dark:text-zinc-400 line-clamp-2">{post.summary || post.content.slice(0, 120) + '...'}</p>
                
                <div className="flex items-center space-x-4 pt-2 text-[10px] text-slate-400">
                  <span className="flex items-center space-x-1">
                    <Eye className="w-3.5 h-3.5" />
                    <span>{post.views}</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <Heart className="w-3.5 h-3.5" />
                    <span>{post.likes?.length || 0}</span>
                  </span>
                </div>
              </motion.div>
            ))
          )}
        </div>

      </div>

    </div>
  );
};

export default UserProfile;
