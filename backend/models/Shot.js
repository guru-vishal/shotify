import mongoose from 'mongoose';

const shotSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  videoUrl: String,
  predictedShot: String,
  confidence: Number,
  uploadedAt: { type: Date, default: Date.now },
});

export default mongoose.model('Shot', shotSchema);
