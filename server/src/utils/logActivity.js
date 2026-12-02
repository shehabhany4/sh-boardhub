import Activity from '../models/Activity.js';

// الـ log مش لازم يكسر الطلب الأساسي لو فشل
export const logActivity = async (req, action, meta = {}) => {
  try {
    await Activity.create({
      board: req.board._id,
      user: req.user._id,
      action,
      meta,
    });
  } catch (err) {
    console.error('logActivity failed:', err.message);
  }
};