import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    board: { type: mongoose.Schema.Types.ObjectId, ref: 'Board', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    action: {
      type: String,
      required: true,
      enum: [
        'list.created',
        'list.renamed',
        'list.deleted',
        'card.created',
        'card.updated',
        'card.moved',
        'card.deleted',
      ],
    },
    // بيانات إضافية بسيطة (عنوان الكارت، من أي عمود لأي عمود...)
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

activitySchema.index({ board: 1, createdAt: -1 });

export default mongoose.model('Activity', activitySchema);