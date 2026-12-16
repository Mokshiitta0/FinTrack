const express = require('express')
const Notification = require('../models/Notification')
const authMiddleware = require('../middleware/auth.middleware')

const router = express.Router()
router.use(authMiddleware)

router.get('/', async (req, res, next) => {
  try {
    const notifications = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean()
    res.json({ notifications })
  } catch (error) {
    next(error)
  }
})

router.patch('/:id/read', async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { isRead: true },
      { new: true },
    )
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found.' })
    }
    return res.json({ notification })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
