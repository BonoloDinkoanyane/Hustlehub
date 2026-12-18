const Gig = require('../models/Gig');
const Booking = require('../models/Booking');
const Transaction = require('../models/Transaction');
const { logEvent } = require('../utils/logger');

async function createBooking(req, res, next) {
  try {
    const { gigId } = req.body;

    const gig = await Gig.findById(gigId);

    if (!gig) return res.status(404).json({
      success: false,
      message: 'Gig not found.'
    });

    if (gig.owner.toString() === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot book your own gig.'
      });
    }

    // client comes from the verified token
    let booking;
    try {
      booking = await Booking.create({
          gig: gig._id,
          client: req.user.id,
          freelancer: gig.owner
      });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'You have already booked this gig.'
        });
      }
      throw err;
    }

    // the amount is read from the stored gig; a client can never choose their own price
    let transaction;

    try {
      transaction = await Transaction.create({
        booking: booking._id,
        client: req.user.id,
        freelancer: gig.owner,
        amount: gig.price,
      });
    } catch (err) {
      // a failed transaction never leaves an orphaned booking
      await Booking.findByIdAndDelete(booking._id);

      throw err;
    }

    logEvent('info', 'booking.created', {
      bookingId: booking._id.toString(),
      transactionId: transaction._id.toString(),
      clientId: req.user.id,
      freelancerId: gig.owner.toString(),
      amount: transaction.amount,
    });
    logEvent('info', 'transaction.created', {
      transactionId: transaction._id.toString(),
      bookingId: booking._id.toString(),
      amount: transaction.amount,
    });
    return res.status(201).json({ success: true, booking, transaction });
  } catch (err) {
    next(err);
  }
}

async function listBookings(req, res, next) {
  try {
    const filters = {
      client: { client: req.user.id },
      freelancer: { freelancer: req.user.id },
      admin: {},
    };

    const filter = filters[req.user.role];

    if (!filter) return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action.'
    });

    const bookings = await Booking.find(filter).sort({
        createdAt: -1
    }).populate('gig', 'title price');

    return res.status(200).json({
        success: true,
        bookings
    });

  } catch (err) {
    next(err);
  }
}

module.exports = { createBooking, listBookings };