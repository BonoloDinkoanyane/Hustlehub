const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const { isLocked, recordFailure, clearAttempts } = require('../utils/loginAttemptTracker');
const logger = require('../utils/logger');

const SALT_ROUNDS = 12;
const SELF_SERVICE_ROLES = ['client', 'freelancer'];
const DEFAULT_ROLE = 'client';

async function register(req, res, next) {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        errors: errors.array().map(e => e.msg) 
    });
    }

    const { email, password, role } = req.body;

    if (role !== undefined && !SELF_SERVICE_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid account role.'
      });
    }

    const assignedRole = role || DEFAULT_ROLE;

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      logger.warn('auth.register.duplicate', { 
        email, 
        ip: 
        req.ip 
      });

      return res.status(409).json({ 
        success: false, 
        message: 'An account with this email already exists.' 
      });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const newUser = await User.create({ 
      email, 
      passwordHash, 
      role: assignedRole 
    });

    logger.info('auth.register.success', { 
      userId: newUser._id.toString(), 
      email, 
      ip: req.ip,
      role: assignedRole
    });

    return res.status(201).json({ 
        success: true, 
        message: 'Account created successfully.' 
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        errors: errors.array().map(e => e.msg) 
      });
    }

    const { email, password } = req.body;

    if (isLocked(email)) {
      logger.warn('auth.login.blocked_locked_account', { email, ip: req.ip });
      return res.status(429).json({
        success: false,
        message: 'Too many failed attempts on this account. Please try again in 15 minutes.',
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      recordFailure(email);
      logger.warn('auth.login.failed', { 
        email, 
        reason: 'no_such_user', 
        ip: req.ip 
      });

      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password.' 
      });
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatches) {
      recordFailure(email);
      logger.warn('auth.login.failed', { 
          email, 
          reason: 'bad_password', 
          ip: req.ip 
        });

      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password.' //identical message for both cases to avoid giving hints to attackers
      });
    }

    clearAttempts(email);

    logger.info('auth.login.success', { 
      userId: user._id.toString(), 
      email, 
      ip: req.ip 
    });

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
    );

    return res.status(200).json({ 
        success: true, 
        token 
    });
  } catch (err) {
    next(err);
  }
}

async function getCurrentUser(req, res, next) {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found.' 
      });
    }

    return res.status(200).json({ 
        success: true, 
        user: { 
            id: user._id, 
            email: user.email, 
            role: user.role 
        } 
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, getCurrentUser };