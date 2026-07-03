import React from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import EditorArea from '../../components/blog/EditorArea';
import { motion } from 'framer-motion';

const CreateBlog = () => {
  const navigate = useNavigate();

  const handleSavePost = async (postData) => {
    const res = await api.post('/posts', postData);
    const savedPost = res.data.data.post;
    navigate(`/blog/${savedPost.slug}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6 py-6 px-4 md:px-8 max-w-7xl mx-auto"
    >
      <div className="space-y-1">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-800 dark:text-zinc-100">
          Create New Article
        </h1>
        <p className="text-sm text-slate-500 dark:text-zinc-400">
          Draft your ideas, configure categories/tags, and publish to the community.
        </p>
      </div>

      <EditorArea onSave={handleSavePost} />
    </motion.div>
  );
};

export default CreateBlog;
