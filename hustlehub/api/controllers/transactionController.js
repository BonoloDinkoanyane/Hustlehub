const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const { calculateAnnualTax, explainTax, TAX_THRESHOLD_2027 } = require('../utils/taxCalculator');


async function listTransactions(req, res, next) {
  try {
    // the filter comes from the verified role and id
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

    const transactions = await Transaction.find(filter).sort({ createdAt: -1 });

    return res.status(200).json({ 
        success: true, 
        transactions 
    });
  } catch (err) {
    next(err);
  }
}

async function getIncome(req, res, next) {
  try {
    const [summary] = await Transaction.aggregate([
      { $match: { freelancer: new mongoose.Types.ObjectId(req.user.id) } },
      { $group: { _id: null, totalEarned: { $sum: '$amount' }, bookingCount: { $sum: 1 } } },
    ]);

    const totalEarned = summary ? summary.totalEarned : 0;
    const tax = calculateAnnualTax(totalEarned);

    return res.status(200).json({
      success: true,
      totalEarned,
      bookingCount: summary ? summary.bookingCount : 0,
      taxThreshold: TAX_THRESHOLD_2027,
      taxEstimate: tax.taxPayable,
      taxRateExplanation: explainTax(tax, totalEarned, TAX_THRESHOLD_2027),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { listTransactions, getIncome };