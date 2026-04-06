var express = require('express');
var router = express.Router();
let inventoryModel = require('../schemas/inventories');

// 1. Get all inventories
router.get('/', async function (req, res, next) {
    try {
        let result = await inventoryModel.find({}).populate('product');
        res.send(result);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

// 2. Get inventory by ID (có join với product)
router.get('/:id', async function (req, res, next) {
    try {
        let result = await inventoryModel.findById(req.params.id).populate('product');
        if (result) {
            res.send(result);
        } else {
            res.status(404).send({ message: "Inventory not found" });
        }
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

// 3. Add_stock ({product, quantity}) - POST tăng stock tương ứng với quantity
router.post('/add-stock', async function (req, res, next) {
    try {
        const { product, quantity } = req.body;
        if (!product || quantity === undefined) {
             return res.status(400).send({ message: "Product ID and quantity are required" });
        }
        
        let inventory = await inventoryModel.findOneAndUpdate(
            { product: product },
            { $inc: { stock: quantity } },
            { new: true, upsert: true } // Create if not exists (redundant if post-save hook works, but safe)
        );
        res.send(inventory);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

// 4. Remove_stock ({product, quantity}) - POST giảm stock tương ứng với quantity
router.post('/remove-stock', async function (req, res, next) {
    try {
        const { product, quantity } = req.body;
        if (!product || quantity === undefined) {
             return res.status(400).send({ message: "Product ID and quantity are required" });
        }

        let inventory = await inventoryModel.findOne({ product: product });
        if (!inventory) {
            return res.status(404).send({ message: "Inventory not found" });
        }

        if (inventory.stock < quantity) {
            return res.status(400).send({ message: "Insufficient stock" });
        }

        inventory.stock -= quantity;
        await inventory.save();
        res.send(inventory);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

// 5. reservation : post ({product, quantity}) - POST giảm stock và tăng reserved tương ứng với quantity
router.post('/reservation', async function (req, res, next) {
    try {
        const { product, quantity } = req.body;
        if (!product || quantity === undefined) {
             return res.status(400).send({ message: "Product ID and quantity are required" });
        }

        let inventory = await inventoryModel.findOne({ product: product });
        if (!inventory) {
            return res.status(404).send({ message: "Inventory not found" });
        }

        if (inventory.stock < quantity) {
            return res.status(400).send({ message: "Insufficient stock for reservation" });
        }

        inventory.stock -= quantity;
        inventory.reserved += quantity;
        await inventory.save();
        res.send(inventory);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

// 6. sold : post ({product, quantity}) - POST giảm reservation và tăng soldCount tương ứng với quantity
router.post('/sold', async function (req, res, next) {
    try {
        const { product, quantity } = req.body;
        if (!product || quantity === undefined) {
             return res.status(400).send({ message: "Product ID and quantity are required" });
        }

        let inventory = await inventoryModel.findOne({ product: product });
        if (!inventory) {
            return res.status(404).send({ message: "Inventory not found" });
        }

        if (inventory.reserved < quantity) {
            return res.status(400).send({ message: "Insufficient reservation count" });
        }

        inventory.reserved -= quantity;
        inventory.soldCount += quantity;
        await inventory.save();
        res.send(inventory);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

module.exports = router;
