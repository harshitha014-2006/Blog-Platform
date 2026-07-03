import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../services/api';
import EditorArea from '../../components/blog/EditorArea';
import { motion } from 'framer-motion';

const EditBlog = () => {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchPost = async () => {
      try {
        const res = await api.get(`/posts/slug/${id}`); // We query using ID or Slug
        setPost(res.data.data.post);
      } catch (err) {
        // Try direct fetch if slug fails or ID query
        try {
          const res2 = await api.get(`/posts/${id}`);
          setPost(res2.data.data.post);
        } catch (e) {
          setError('Failed to fetch article details.');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchPost();
  }, [id]);

  const handleUpdatePost = async (postData) => {
    await api.put(`/posts/${post._id}`, postData);
    navigate(`/blog/${post.slug}`);
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 font-medium">{error || 'Article not found.'}</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6 py-6 px-4 md:px-8 max-w-7xl mx-auto"
    >
      <div className="space-y-1">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-800 dark:text-zinc-100">
          Edit Article
        </h1>
        <p className="text-sm text-slate-500 dark:text-zinc-400">
          Modify your content, update settings, or check revision history.
        </p>
      </div>

      <EditorArea initialData={post} onSave={handleUpdatePost} isEditing={true} />
    </motion.div>
  );
};

export default EditBlog;
