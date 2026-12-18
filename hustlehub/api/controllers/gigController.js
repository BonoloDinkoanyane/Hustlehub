const Gig = require('../models/Gig');
const logger = require('../utils/logger');

// compares the stored owner with the identity from the verified JWT, 
// never with anything the client sends
function isOwner(gig, user) {
  return gig.owner.toString() === user.id;
}

async function listGigs(req, res, next) {
  try {
    const gigs = await Gig.find().sort({ createdAt: -1 });

    return res.status(200).json({ 
        success: true, 
        gigs 
    });

  } catch (err) {
    next(err);
  }
}

async function listMyGigs(req, res, next) {
  try {
    const gigs = await Gig.find({ owner: req.user.id }).sort({ createdAt: -1 });

    return res.status(200).json({ 
        success: true, 
        gigs 
    });
    
  } catch (err) {
    next(err);
  }
}

async function getGig(req, res, next) {
  try {
    const gig = await Gig.findById(req.params.id);
    if (!gig) return res.status(404).json({ success: false, message: 'Gig not found.' });
    return res.status(200).json({ 
        success: true, 
        gig 
    });
  } catch (err) {
    next(err);
  }
}

async function createGig(req, res, next) {
  try {
    const { title, description, price, category } = req.body;

    const gig = await Gig.create({ 
        title, 
        description, 
        price, 
        category, 
        owner: req.user.id 
    });

    logger.info('gig.created', {
      gigId: gig._id.toString(),
      ownerId: req.user.id,
      title: gig.title,
      price: gig.price,
    });

    return res.status(201).json({ 
        success: true, 
        gig 
    });

  } catch (err) {
    next(err);
  }
}

async function updateGig(req, res, next) {
  try {
    const gig = await Gig.findById(req.params.id);

    if (!gig) return res.status(404).json({ 
        success: false, 
        message: 'Gig not found.' 
    });

    // only the owner may edit
    if (!isOwner(gig, req.user)) {
      logger.warn('gig.update_denied', {
        gigId: gig._id.toString(),
        attemptedBy: req.user.id,
        ownerId: gig.owner.toString(),
      });

      return res.status(403).json({ 
        success: false, 
        message: 'You can only modify your own gigs.' 
      });
    }

    const { title, description, price, category } = req.body; 
    gig.title = title;
    gig.description = description;
    gig.price = price;
    gig.category = category;
    await gig.save();

    return res.status(200).json({ 
        success: true, 
        gig 
    });
  } catch (err) {
    next(err);
  }
}

async function deleteGig(req, res, next) {
  try {
    const gig = await Gig.findById(req.params.id);

    if (!gig) return res.status(404).json({ 
        success: false, 
        message: 'Gig not found.' 
    });

    // owner or admin
    if (req.user.role !== 'admin' && !isOwner(gig, req.user)) {
      logger.warn('gig.delete_denied', {
        gigId: gig._id.toString(),
        attemptedBy: req.user.id,
        ownerId: gig.owner.toString(),
      });

      return res.status(403).json({ 
        success: false, 
        message: 'You can only delete your own gigs.' 
      });
    }

    const deletedByAdmin = req.user.role === 'admin' && !isOwner(gig, req.user);

    await gig.deleteOne();

    logger.info('gig.deleted', {
      gigId: gig._id.toString(),
      ownerId: gig.owner.toString(),
      deletedBy: req.user.id,
      deletedByAdmin,
    });

    return res.status(200).json({ 
        success: true, 
        message: 'Gig deleted.' 
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { listGigs, listMyGigs, getGig, createGig, updateGig, deleteGig };