'use strict';

const express = require('express');
const router = express.Router();
const {speak} = require('../controllers/speakController');

router.get('/:text', speak);

module.exports = router;
