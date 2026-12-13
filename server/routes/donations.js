import { Router } from 'express';
import Donation from '../models/Donation.js';
import { requireAuth, allowRoles } from '../middleware/auth.js';

const router = Router();
const populatePeople = [{ path: 'donor', select: 'name organization role' }, { path: 'claimedBy', select: 'name organization role' }];
const transitions = { Claimed: 'Picked Up', 'Picked Up': 'Delivered' };

router.get('/', async (req, res, next) => {
  try {
    const filter = { status: 'Posted' };
    const conditions = [];
    const escapeRegex = value => [...value].map(char => '.+?^${}()|[]*'.includes(char) || char.charCodeAt(0) === 92 ? String.fromCharCode(92) + char : char).join('');
    if (req.query.city) {
      const location = new RegExp(escapeRegex(String(req.query.city).slice(0, 80)), 'i');
      conditions.push({ $or: [{ city: location }, { area: location }] });
    }
    if (req.query.q) {
      const search = new RegExp(escapeRegex(String(req.query.q).slice(0, 80)), 'i');
      conditions.push({ $or: ['title', 'category', 'city', 'area', 'note'].map(key => ({ [key]: search })) });
    }
    if (conditions.length) filter.$and = conditions;
    const donations = await Donation.find(filter).populate(populatePeople).sort({ createdAt: -1 }).limit(60);
    res.json({ donations });
  } catch (error) { next(error); }
});

router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { $or: [{ donor: req.user._id }, { claimedBy: req.user._id }] };
    const donations = await Donation.find(filter).populate(populatePeople).sort({ updatedAt: -1 }).limit(100);
    res.json({ donations });
  } catch (error) { next(error); }
});

router.post('/', requireAuth, allowRoles('donor', 'admin'), async (req, res, next) => {
  try {
    const { title, category, quantity, unit, city, area, pickupWindow, note } = req.body || {};
    if (!title || !category || !unit || !city || !pickupWindow || !Number.isFinite(Number(quantity)) || Number(quantity) < 1) {
      return res.status(400).json({ message: 'Add a title, category, quantity, unit, city, and pickup window.' });
    }
    const donation = await Donation.create({ title, category, quantity: Number(quantity), unit, city, area, pickupWindow, note, donor: req.user._id, statusHistory: [{ status: 'Posted', changedBy: req.user._id }] });
    await donation.populate(populatePeople);
    res.status(201).json({ donation });
  } catch (error) { next(error); }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) return res.status(404).json({ message: 'Donation not found.' });
    const isOwner = String(donation.donor) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';
    if (!isAdmin && (!isOwner || donation.status !== 'Posted')) {
      return res.status(403).json({ message: 'Only the donor can remove an unclaimed listing.' });
    }
    await donation.deleteOne();
    res.json({ message: 'Donation listing removed.' });
  } catch (error) { next(error); }
});

router.patch('/:id/claim', requireAuth, allowRoles('ngo', 'admin'), async (req, res, next) => {
  try {
    const donation = await Donation.findOneAndUpdate(
      { _id: req.params.id, status: 'Posted', claimedBy: null },
      { $set: { status: 'Claimed', claimedBy: req.user._id }, $push: { statusHistory: { status: 'Claimed', changedBy: req.user._id, changedAt: new Date() } } },
      { new: true, runValidators: true }
    ).populate(populatePeople);
    if (!donation) return res.status(409).json({ message: 'This listing is no longer available to claim.' });
    res.json({ donation });
  } catch (error) { next(error); }
});

router.patch('/:id/status', requireAuth, async (req, res, next) => {
  try {
    const { status: nextStatus } = req.body || {};
    const donation = await Donation.findById(req.params.id);
    if (!donation) return res.status(404).json({ message: 'Donation not found.' });
    if (req.user.role !== 'admin' && String(donation.claimedBy) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the claiming NGO or an admin can update pickup progress.' });
    }
    if (transitions[donation.status] !== nextStatus) return res.status(400).json({ message: `Invalid status change. The next step after ${donation.status} is ${transitions[donation.status] || 'none'}.` });
    donation.status = nextStatus;
    donation.statusHistory.push({ status: nextStatus, changedBy: req.user._id });
    await donation.save();
    await donation.populate(populatePeople);
    res.json({ donation });
  } catch (error) { next(error); }
});

export default router;
