import Post from '../models/Post.js';
import { logAudit } from './auditLogger.js';

/**
 * Starts a background timer that sweeps the database every 60 seconds 
 * for scheduled articles whose publication time has passed, releasing them publicly.
 */
export const startScheduler = () => {
  console.log('Background scheduler started. Checking for scheduled posts every minute...');

  setInterval(async () => {
    try {
      const now = new Date();

      // Find posts marked as Scheduled with scheduled time <= current time
      const postsToPublish = await Post.find({
        status: 'Scheduled',
        scheduledAt: { $lte: now },
        isSoftDeleted: false,
      });

      if (postsToPublish.length > 0) {
        console.log(`[Scheduler] Found ${postsToPublish.length} scheduled post(s) to publish.`);

        for (const post of postsToPublish) {
          post.status = 'Published';
          await post.save({ validateBeforeSave: false });

          console.log(`[Scheduler] Successfully published post: "${post.title}"`);

          await logAudit({
            userId: post.author,
            action: 'POST_SCHEDULED_PUBLISH_SUCCESS',
            details: { postId: post._id, title: post.title },
          });
        }
      }
    } catch (err) {
      console.error('[Scheduler Error]: Failed to check or publish scheduled posts:', err);
    }
  }, 60000); // 60 seconds check
};
