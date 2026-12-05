import mongoose from 'mongoose';

const refreshSessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User',
  },
  tokenIdHash: {
    type: String,
    required: true,
    unique: true,
    select: false,
  },
  expiresAt: {
    type: Date,
    required: true,
    expires: 0,
  },
}, {
  collection: 'refresh_sessions',
  versionKey: false,
});

export const RefreshSession = mongoose.models.RefreshSession
  ?? mongoose.model('RefreshSession', refreshSessionSchema);
