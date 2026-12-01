import mongoose from 'mongoose';

const memberSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['owner', 'member'], default: 'member' },
  },
  { _id: false }
);

const workspaceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    members: [memberSchema],
  },
  { timestamps: true }
);

// بحث أسرع عن الـ workspaces بتاعة مستخدم معين
workspaceSchema.index({ 'members.user': 1 });

export default mongoose.model('Workspace', workspaceSchema);