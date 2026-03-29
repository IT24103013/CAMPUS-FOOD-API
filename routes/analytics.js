const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const router = express.Router();

/**
 * 8.1 Total Amount Spent by a Student
 * GET /analytics/total-spent/:studentId
 */
router.get('/total-spent/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(studentId)) {
            return res.status(400).json({ error: 'Invalid student ID' });
        }

        const aggregation = await Order.aggregate([
            { $match: { student: new mongoose.Types.ObjectId(studentId) } },
            { $group: { _id: "$student", totalSpent: { $sum: "$totalPrice" } } }
        ]);

        const totalSpent = aggregation.length > 0 ? aggregation[0].totalSpent : 0;

        res.json({ studentId, totalSpent });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

/**
 * 8.2 Top Selling Menu Items
 * GET /analytics/top-menu-items?limit=5
 */
router.get('/top-menu-items', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 5;

        const results = await Order.aggregate([
            { $unwind: "$items" },
            { $group: { _id: "$items.menuItem", totalQuantity: { $sum: "$items.quantity" } } },
            { $sort: { totalQuantity: -1 } },
            { $limit: limit }
        ]);

        const populatedResults = await MenuItem.populate(results, { path: "_id", select: "name price category" });

        const formattedResult = populatedResults.map(item => ({
            menuItem: item._id,
            totalQuantity: item.totalQuantity
        }));

        res.json(formattedResult);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

/**
 * 8.3 Daily Order Counts
 * GET /analytics/daily-orders
 */
router.get('/daily-orders', async (req, res) => {
    try {
        const results = await Order.aggregate([
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                    orderCount: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        const formattedResult = results.map(item => ({
            date: item._id,
            orderCount: item.orderCount
        }));

        res.json(formattedResult);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;