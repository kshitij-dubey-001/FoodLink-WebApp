import { Router } from 'express';
import User from '../models/User.js';
import { requireAuth, allowRoles } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, allowRoles('admin'));

router.get('/users', async (_req, res, next) => {
  try {
    const users = await User.find().select('name email role organization isActive createdAt').sort({ createdAt: -1 }).limit(200);
    res.json({ users });
  } catch (error) { next(error); }
});

router.patch('/users/:id/active', async (req, res, next) => {
  try {
    if (String(req.user._id) === req.params.id) return res.status(400).json({ message: 'You cannot suspend your own admin account.' });
    if (typeof req.body?.isActive !== 'boolean') return res.status(400).json({ message: 'Send isActive as true or false.' });
    const user = await User.findByIdAndUpdate(req.params.id, { isActive: req.body.isActive }, { new: true, runValidators: true })
      .select('name email role organization isActive createdAt');
    if (!user) return res.status(404).json({ message: 'Account not found.' });
    res.json({ user });
  } catch (error) { next(error); }
});

export default router;
