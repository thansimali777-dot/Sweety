const express = require('express');
const authenticateToken = require('./authMiddleware');
const {
  createReading,
  getReadings,
  getReading,
  updateReading,
  deleteReading
} = require('./glucoseController');

const router = express.Router();

router.use(authenticateToken);

router.post('/', createReading);
router.get('/', getReadings);
router.get('/:id', getReading);
router.put('/:id', updateReading);
router.delete('/:id', deleteReading);

module.exports = router;
