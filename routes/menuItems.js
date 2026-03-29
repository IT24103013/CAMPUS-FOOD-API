const express = require('express');
const MenuItem = require('../models/MenuItem');
const router = express.Router();

// POST /menu-items – create menu item
router.post('/', async (req, res) => {
    try {
        const menuItem = new MenuItem(req.body);
        const savedItem = await menuItem.save();
        res.status(201).json(savedItem);
    } catch (err) {
        console.error(err);
        res.status(400).json({ error: err.message });
    }
});

// GET /menu-items – list all menu items
router.get('/', async (req, res) => {
    try {
        const items = await MenuItem.find().sort({ createdAt: -1 });
        res.json(items);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// GET /menu-items/search?name=...&category=...
router.get('/search', async (req, res) => {
    try {
        const { name, category } = req.query;
        let filter = {};

        if (name) {
            filter.name = { $regex: name, $options: 'i' }; // Case-insensitive match
        }
        if (category) {
            filter.category = category;
        }

        const filteredItems = await MenuItem.find(filter).sort({ name: 1 });
        res.json(filteredItems);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;