import mongoose from 'mongoose';

const donationSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  category: { type: String, required: true, enum: ['Prepared meals', 'Fresh produce', 'Bakery', 'Dairy', 'Packaged food', 'Other'] },
  quantity: { type: Number, required: true, min: 1, max: 100000 },
  unit: { type: String, required: true, trim: true, maxlength: 40 },
  city: { type: String, required: true, trim: true, maxlength: 80 },
  area: { type: String, trim: true, maxlength: 100, default: '' },
  pickupWindow: { type: String, required: true, trim: true, maxlength: 120 },
  note: { type: String, trim: true, maxlength: 500, default: '' },
  status: { type: String, enum: ['Posted', 'Claimed', 'Picked Up', 'Delivered'], default: 'Posted', index: true },
  donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  claimedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  statusHistory: [{ status: { type: String, enum: ['Posted', 'Claimed', 'Picked Up', 'Delivered'] }, changedAt: { type: Date, default: Date.now }, changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } }]
}, { timestamps: true });

donationSchema.index({ city: 1, area: 1, status: 1 });
donationSchema.index({ title: 'text', category: 'text', city: 'text', area: 'text', note: 'text' });

donationSchema.set('toJSON', { virtuals: true, transform: (_doc, ret) => { delete ret.__v; return ret; } });
export default mongoose.model('Donation', donationSchema);
