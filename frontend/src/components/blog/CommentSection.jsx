import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import {
  MessageSquare, Heart, ThumbsDown, Pin, MoreVertical, Edit2, Trash,
  AlertTriangle, CornerDownRight, Send, ShieldAlert, Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const CommentSection = ({ postId, postAuthorId }) => {
  const { user, isAuthenticated } = useAuth();
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toxicityWarning, setToxicityWarning] = useState('');
  
  // Dynamic action states
  const [replyToId, setReplyToId] = useState(null); // ID of comment being replied to
  const [replyContent, setReplyContent] = useState('');
  const [editingId, setEditingId] = useState(null); // ID of comment being edited
  const [editContent, setEditContent] = useState('');
  const [loadedReplies, setLoadedReplies] = useState({}); // { commentId: [replies] }

  useEffect(() => {
    fetchComments();
  }, [postId]);

  const fetchComments = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/comments/post/${postId}`);
      setComments(res.data.data.comments);
    } catch (err) {
      console.error('Failed to load comments');
    } finally {
      setLoading(false);
    }
  };

  const handleFetchReplies = async (commentId) => {
    try {
      const res = await api.get(`/comments/${commentId}/replies`);
      setLoadedReplies(prev => ({
        ...prev,
        [commentId]: res.data.data.replies
      }));
    } catch (err) {
      console.error('Failed to load replies');
    }
  };

  const checkToxicity = async (text) => {
    try {
      const res = await api.post('/ai/toxicity', { text });
      return res.data.data; // { isToxic, toxicityScore, classification }
    } catch (e) {
      return { isToxic: false }; // fallback safe
    }
  };

  const handleSubmitRootComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setSubmitting(true);
    setToxicityWarning('');
    try {
      // AI Toxicity moderate check before saving
      const check = await checkToxicity(newComment);
      if (check.isToxic) {
        setToxicityWarning(`Comment flagged by AI toxicity filter (${check.toxicityScore}% score). Please write respectfully.`);
        setSubmitting(false);
        return;
      }

      const res = await api.post('/comments', {
        postId,
        content: newComment
      });

      setComments(prev => [res.data.data.comment, ...prev]);
      setNewComment('');
    } catch (err) {
      console.error('Failed to post comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReply = async (parentCommentId) => {
    if (!replyContent.trim()) return;

    setSubmitting(true);
    try {
      const check = await checkToxicity(replyContent);
      if (check.isToxic) {
        alert('Your reply has been flagged as toxic by AI and cannot be submitted.');
        setSubmitting(false);
        return;
      }

      const res = await api.post('/comments', {
        postId,
        content: replyContent,
        parentCommentId
      });

      // Update loaded replies
      setLoadedReplies(prev => ({
        ...prev,
        [parentCommentId]: [...(prev[parentCommentId] || []), res.data.data.comment]
      }));

      setReplyContent('');
      setReplyToId(null);
    } catch (err) {
      console.error('Failed to post reply');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateComment = async (commentId) => {
    if (!editContent.trim()) return;
    try {
      const res = await api.put(`/comments/${commentId}`, { content: editContent });
      
      // Update local state
      setComments(prev => prev.map(c => c._id === commentId ? res.data.data.comment : c));
      
      // Update replies states if it was a reply
      for (const parentId in loadedReplies) {
        setLoadedReplies(prev => ({
          ...prev,
          [parentId]: prev[parentId].map(r => r._id === commentId ? res.data.data.comment : r)
        }));
      }

      setEditingId(null);
      setEditContent('');
    } catch (err) {
      console.error('Failed to update comment');
    }
  };

  const handleDeleteComment = async (commentId, parentId = null) => {
    if (!window.confirm('Delete this comment and all its replies?')) return;
    try {
      await api.delete(`/comments/${commentId}`);
      
      if (parentId) {
        setLoadedReplies(prev => ({
          ...prev,
          [parentId]: prev[parentId].filter(r => r._id !== commentId)
        }));
      } else {
        setComments(prev => prev.filter(c => c._id !== commentId));
      }
    } catch (err) {
      console.error('Failed to delete comment');
    }
  };

  const handleToggleLike = async (commentId, isReply = false, parentId = null) => {
    if (!isAuthenticated) return;
    try {
      const res = await api.post(`/comments/${commentId}/like`);
      const { likesCount } = res.data;

      // Update state helper
      const updateLikes = (list) => list.map(c => c._id === commentId ? { ...c, likes: res.data.liked ? [...c.likes, user._id] : c.likes.filter(id => id !== user._id) } : c);

      if (isReply && parentId) {
        setLoadedReplies(prev => ({ ...prev, [parentId]: updateLikes(prev[parentId]) }));
      } else {
        setComments(prev => updateLikes(prev));
      }
    } catch (err) {
      console.error('Failed to like comment');
    }
  };

  const handleTogglePin = async (commentId) => {
    try {
      const res = await api.post(`/comments/${commentId}/pin`);
      
      // Re-fetch comments to reflect pin position at top
      fetchComments();
    } catch (err) {
      console.error('Failed to pin comment');
    }
  };

  const handleReportComment = async (commentId) => {
    const reason = window.prompt('Provide a reason for reporting this comment:');
    if (!reason) return;
    try {
      await api.post(`/comments/${commentId}/report`, { reason });
      alert('Report submitted successfully.');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to report comment.');
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-bold text-slate-800 dark:text-zinc-200 flex items-center space-x-2">
        <MessageSquare className="w-5 h-5 text-primary-500" />
        <span>Discussion ({comments.length + Object.values(loadedReplies).flat().length})</span>
      </h3>

      {/* Root Comment Form */}
      {isAuthenticated ? (
        <form onSubmit={handleSubmitRootComment} className="space-y-3">
          {toxicityWarning && (
            <div className="flex items-center space-x-2 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 p-3 rounded-lg text-xs border border-red-100 dark:border-red-900/30">
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <span>{toxicityWarning}</span>
            </div>
          )}
          <div className="relative">
            <textarea
              placeholder="What are your thoughts on this article?"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="w-full h-24 p-3 pr-12 border rounded-xl bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-1 focus:ring-primary-500 dark:text-zinc-200"
            />
            <button
              type="submit"
              disabled={submitting || !newComment.trim()}
              className="absolute bottom-3 right-3 p-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors active:scale-95 disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      ) : (
        <div className="p-4 bg-slate-50 dark:bg-zinc-900/40 rounded-xl border border-slate-200/60 dark:border-zinc-800/40 text-center text-sm">
          Please{' '}
          <Link to="/login" className="text-primary-600 font-semibold hover:underline">
            log in
          </Link>{' '}
          to write comments.
        </div>
      )}

      {/* Comment List */}
      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2].map(n => (
            <div key={n} className="flex space-x-3">
              <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-zinc-800"></div>
              <div className="flex-1 space-y-2 py-1">
                <div className="h-3 bg-slate-200 dark:bg-zinc-800 rounded w-1/4"></div>
                <div className="h-3 bg-slate-200 dark:bg-zinc-800 rounded w-3/4"></div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {comments.map((comment) => (
            <div key={comment._id} className="space-y-4 border-b border-slate-100 dark:border-zinc-800/40 pb-4">
              
              {/* Comment Box */}
              <div className="flex space-x-3 items-start group">
                <img
                  src={comment.author.profile.avatar || 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png'}
                  alt={comment.author.name}
                  className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                />
                
                <div className="flex-1 space-y-1">
                  {/* Header info */}
                  <div className="flex items-center space-x-2 flex-wrap text-xs">
                    <span className="font-bold text-slate-700 dark:text-zinc-300">{comment.author.name}</span>
                    <span className="text-slate-400">@{comment.author.username}</span>
                    {comment.isPinned && (
                      <span className="flex items-center space-x-1 text-primary-600 font-bold bg-primary-50 dark:bg-primary-950/20 px-1.5 py-0.5 rounded text-[10px]">
                        <Pin className="w-3 h-3 rotate-45" />
                        <span>Pinned</span>
                      </span>
                    )}
                  </div>

                  {/* Comment text / edit box */}
                  {editingId === comment._id ? (
                    <div className="flex items-center space-x-2 mt-1">
                      <input
                        type="text"
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="flex-1 px-3 py-1 text-xs border rounded-lg bg-slate-50 dark:bg-zinc-800 dark:text-zinc-200 focus:outline-none"
                      />
                      <button
                        onClick={() => handleUpdateComment(comment._id)}
                        className="p-1 text-emerald-500 border rounded hover:bg-slate-50 dark:hover:bg-zinc-800"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-600 dark:text-zinc-400">{comment.content}</p>
                  )}

                  {/* Comment Actions bar */}
                  <div className="flex items-center space-x-4 pt-1.5 text-xs text-slate-400">
                    <button
                      onClick={() => handleToggleLike(comment._id, false)}
                      className={`flex items-center space-x-1 hover:text-primary-600 ${
                        user && comment.likes.includes(user._id) ? 'text-primary-600 font-bold' : ''
                      }`}
                    >
                      <Heart className="w-3.5 h-3.5" />
                      <span>{comment.likes.length}</span>
                    </button>

                    <button
                      onClick={() => {
                        setReplyToId(comment._id);
                        setReplyContent('');
                      }}
                      className="hover:text-primary-600"
                    >
                      Reply
                    </button>

                    {/* Report action */}
                    {user && comment.author._id !== user._id && (
                      <button onClick={() => handleReportComment(comment._id)} className="hover:text-amber-500">
                        Report
                      </button>
                    )}

                    {/* Author pinning comment */}
                    {user && user._id === postAuthorId && (
                      <button onClick={() => handleTogglePin(comment._id)} className="hover:text-primary-500 flex items-center space-x-1">
                        <Pin className="w-3 h-3" />
                        <span>{comment.isPinned ? 'Unpin' : 'Pin'}</span>
                      </button>
                    )}

                    {/* Owner controls */}
                    {user && comment.author._id === user._id && (
                      <>
                        <button
                          onClick={() => {
                            setEditingId(comment._id);
                            setEditContent(comment.content);
                          }}
                          className="hover:text-blue-500"
                        >
                          Edit
                        </button>
                        <button onClick={() => handleDeleteComment(comment._id)} className="hover:text-red-500">
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Nested Reply form */}
              {replyToId === comment._id && (
                <div className="pl-10 flex items-center space-x-2">
                  <CornerDownRight className="w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Write a reply..."
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs border rounded-lg bg-slate-50 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 focus:outline-none dark:text-zinc-200"
                  />
                  <button
                    onClick={() => handleSubmitReply(comment._id)}
                    disabled={submitting || !replyContent.trim()}
                    className="px-3 py-1.5 bg-primary-600 text-white rounded-lg text-xs font-semibold"
                  >
                    Reply
                  </button>
                  <button
                    onClick={() => setReplyToId(null)}
                    className="px-2 py-1.5 border border-slate-200 dark:border-zinc-800 rounded-lg text-xs text-slate-500"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {/* Lazy Load Replies control */}
              {!loadedReplies[comment._id] ? (
                <button
                  onClick={() => handleFetchReplies(comment._id)}
                  className="pl-10 text-xs font-semibold text-primary-600 hover:underline flex items-center space-x-1"
                >
                  <CornerDownRight className="w-3.5 h-3.5" />
                  <span>View replies</span>
                </button>
              ) : (
                /* Replies rendering list */
                <div className="pl-10 space-y-3 border-l-2 border-slate-100 dark:border-zinc-800/40 ml-4">
                  {loadedReplies[comment._id].map((reply) => (
                    <div key={reply._id} className="flex space-x-3 items-start">
                      <img
                        src={reply.author.profile.avatar || 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png'}
                        alt={reply.author.name}
                        className="w-6 h-6 rounded-full object-cover flex-shrink-0"
                      />
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center space-x-2 text-[10px]">
                          <span className="font-bold text-slate-700 dark:text-zinc-300">{reply.author.name}</span>
                          <span className="text-slate-400">@{reply.author.username}</span>
                        </div>
                        {editingId === reply._id ? (
                          <div className="flex items-center space-x-2 mt-1">
                            <input
                              type="text"
                              value={editContent}
                              onChange={(e) => setEditContent(e.target.value)}
                              className="flex-1 px-3 py-1 text-xs border rounded-lg bg-slate-50 dark:bg-zinc-800 dark:text-zinc-200 focus:outline-none"
                            />
                            <button
                              onClick={() => handleUpdateComment(reply._id)}
                              className="p-1 text-emerald-500 border rounded"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-600 dark:text-zinc-400">{reply.content}</p>
                        )}
                        <div className="flex items-center space-x-4 pt-1 text-[10px] text-slate-400">
                          <button
                            onClick={() => handleToggleLike(reply._id, true, comment._id)}
                            className={`flex items-center space-x-1 hover:text-primary-600 ${
                              user && reply.likes.includes(user._id) ? 'text-primary-600 font-bold' : ''
                            }`}
                          >
                            <Heart className="w-3 h-3" />
                            <span>{reply.likes.length}</span>
                          </button>
                          {user && reply.author._id === user._id && (
                            <>
                              <button
                                onClick={() => {
                                  setEditingId(reply._id);
                                  setEditContent(reply.content);
                                }}
                                className="hover:text-blue-500"
                              >
                                Edit
                              </button>
                              <button onClick={() => handleDeleteComment(reply._id, comment._id)} className="hover:text-red-500">
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CommentSection;
