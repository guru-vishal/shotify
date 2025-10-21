import Shot from '../models/Shot.js';
import multer from 'multer';
import path from 'path';

// TEMPORARY: Store locally (later use Cloudinary or S3)
const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname)),
});
export const upload = multer({ storage });

export const predictShot = async (req, res) => {
  try {
    // If DEMO_MODE is enabled (for local demos), return a mocked prediction.
    // Otherwise the project should wire in a real ML prediction service here.
    const DEMO_MODE = process.env.DEMO_MODE === 'true' || false;

    if (!DEMO_MODE) {
      return res.status(501).json({
        error: 'Prediction service not implemented. Set DEMO_MODE=true for local demo responses or configure a prediction service.'
      });
    }

    const randomShots = ['Cover Drive', 'Pull Shot', 'Straight Drive', 'Flick Shot', 'Lofted Drive'];
    const predictedShot = randomShots[Math.floor(Math.random() * randomShots.length)];
    const confidence = Number((Math.random() * 100).toFixed(2));

    // Persist the uploaded file metadata
    const shot = await Shot.create({
      userId: req.user.id,
      videoUrl: `/uploads/${req.file.filename}`,
      predictedShot,
      confidence,
    });

    res.json({ predictedShot, confidence });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Save shot metadata (for cases where frontend wants to save analysis result separately)
export const saveShot = async (req, res) => {
  try {
    const { videoName, predictedShot, confidence, processingTime, videoUrl } = req.body;

    const shot = await Shot.create({
      userId: req.user.id,
      videoUrl: videoUrl || '',
      predictedShot,
      confidence,
      uploadedAt: Date.now(),
    });

    res.json({ success: true, shot });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/shot - list shots with optional filters, pagination and sorting
export const getShots = async (req, res) => {
  try {
    const userId = req.user.id;

    // Query params
    const {
      shotType, // comma separated values for predictedShot
      minConfidence,
      maxConfidence,
      startDate,
      endDate,
      sort = 'uploadedAt_desc',
      page = 1,
      limit = 50,
    } = req.query;

    const query = { userId };

    if (shotType) {
      const types = shotType.split(',').map(s => s.trim()).filter(Boolean);
      if (types.length > 0) query.predictedShot = { $in: types };
    }

    // Helper to normalize incoming confidence values. Accept either 0-1 or 0-100
    const normalizeConfidence = (val) => {
      const n = Number(val);
      if (Number.isNaN(n)) return null;
      if (n > 1) return n > 1 ? n / 100 : n; // treat >1 as percentage
      return n;
    };

    const minC = minConfidence ? normalizeConfidence(minConfidence) : null;
    const maxC = maxConfidence ? normalizeConfidence(maxConfidence) : null;
    if (minC !== null || maxC !== null) query.confidence = {};
    if (minC !== null) query.confidence.$gte = minC;
    if (maxC !== null) query.confidence.$lte = maxC;

    if (startDate || endDate) {
      query.uploadedAt = {};
      if (startDate) query.uploadedAt.$gte = new Date(startDate);
      if (endDate) query.uploadedAt.$lte = new Date(endDate);
    }

    // Sorting
    const [sortField, sortDir] = sort.split('_');
    const sortObj = {};
    sortObj[sortField || 'uploadedAt'] = sortDir === 'asc' ? 1 : -1;

    const pageNum = Number(page) || 1;
    const lim = Math.min(Number(limit) || 50, 500);

    const total = await Shot.countDocuments(query);
    const shots = await Shot.find(query)
      .sort(sortObj)
      .skip((pageNum - 1) * lim)
      .limit(lim)
      .lean();

    res.json({ data: shots, total, page: pageNum, limit: lim });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
