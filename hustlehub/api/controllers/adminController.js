const User = require('../models/User');

// select('-passwordHash') guarantees the hash can never leave the server
async function listUsers(req, res, next) {
  try {
    const users = await User.find().select('-passwordHash').sort({ createdAt: -1 });
    return res.status(200).json({ success: true, users });
  } catch (err) {
    next(err);
  }
}

module.exports = { listUsers };