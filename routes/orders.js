const express = require('express');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const Student = require('../models/Student');
const router = express.Router();

// Helper: calculate totalPrice from items
async function calculateTotalPrice(items) {
    const menuItemIds = items.map(item => item.menuItem);
    const menuItems = await MenuItem.find({ _id: { $in: menuItemIds } });
    
    const priceMap = {};
    menuItems.forEach(item => {
        priceMap[item._id.toString()] = item.price;
    });

    let total = 0;
    for (const item of items) {
        const price = priceMap[item.menuItem.toString()];
        if (price === undefined) {
            throw new Error(`Invalid menuItem ID: ${item.menuItem}`);
        }
        total += price * item.quantity;
    }
    return total;
}

// POST /orders – place order
router.post('/', async (req, res) => {
    try {
        const { student, items } = req.body;

        const studentExists = await Student.findById(student);
        if (!studentExists) throw new Error('Student does not exist');
        if (!items || items.length === 0) throw new Error('Items array cannot be empty');

        const totalPrice = await calculateTotalPrice(items);

        const newOrder = new Order({ student, items, totalPrice, status: 'PLACED' });
        const savedOrder = await newOrder.save();

        const populatedOrder = await Order.findById(savedOrder._id)
            .populate('student')
            .populate('items.menuItem');

        res.status(201).json(populatedOrder);
    } catch (err) {
        console.error(err);
        res.status(400).json({ error: err.message });
    }
});

// GET /orders – list orders (with pagination support)
router.get('/', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const orders = await Order.find()
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate('student')
            .populate('items.menuItem');

        const totalOrders = await Order.countDocuments();

        res.json({
            page,
            limit,
            totalOrders,
            totalPages: Math.ceil(totalOrders / limit),
            orders
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// GET /orders/:id – get order by ID
router.get('/:id', async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate('student')
            .populate('items.menuItem');
            
        if (!order) return res.status(404).json({ error: 'Order not found' });
        
        res.json(order);
    } catch (err) {
        console.error(err);
        res.status(400).json({ error: 'Invalid order ID' });
    }
});

// PATCH /orders/:id/status – update order status
router.patch('/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        const allowedStatuses =['PLACED', 'PREPARING', 'DELIVERED', 'CANCELLED'];
        
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ error: 'Invalid status value' });
        }

        const updatedOrder = await Order.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true, runValidators: true }
        ).populate('student').populate('items.menuItem');

        if (!updatedOrder) return res.status(404).json({ error: 'Order not found' });

        res.json(updatedOrder);
    } catch (err) {
        console.error(err);
        res.status(400).json({ error: err.message });
    }
});

// DELETE /orders/:id – delete order
router.delete('/:id', async (req, res) => {
    try {
        const order = await Order.findByIdAndDelete(req.params.id);
        if (!order) return res.status(404).json({ error: 'Order not found' });
        
        res.json({ message: 'Order deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(400).json({ error: 'Invalid order ID' });
    }
});

module.exports = router;