const express = require("express");
const db = require("../models");
const bcrypt = require("bcrypt");
const { generateAccessToken } = require("../middleware/jwt");
const { verifyToken } = require("../middleware/auth.middleware");
const ApiRouter = express.Router();

// --------------- Authenticate user ---------------
// [POST] /api/customers/login
ApiRouter.post("/customers/login", async (req, res, next) => {
    try {
        const { email, password } = req.body;
        console.log(email, password);
        const customer = await db.Customers.findOne({ email: email });
        console.log(customer);
        if (!customer) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }
        const isPasswordMatched = await bcrypt.compare(password, customer.password);
        if (!isPasswordMatched) {
            return res.status(400).json({ message: 'Invalid password' });
        }
        const accessToken = generateAccessToken(customer._id);
        return res.status(200).json({
            token: accessToken
        });
    } catch (error) {
        return res.status(500).json({ message: 'Internal server error', error: error.message });
    }
});
// [GET] /api/customers/profile
ApiRouter.get("/customers/profile", verifyToken, async (req, res, next) => {
    try {
        const customerId = req.customer.id;
        console.log(customerId);
        const customer = await db.Customers.findById(customerId).select('-__v');
        if (!customer) {
            return res.status(400).json({ message: 'Customer not found' });
        }
        // Loại bỏ trường __v và password khỏi response
        // const customerProfile = {
        //     _id: customer._id,
        //     name: customer.name,
        //     email: customer.email,
        //     phone: customer.phone,
        //     address: customer.address
        // };

        return res.status(200).json(customer);
    }
    catch (error) {
        return res.status(500).json({ message: 'Internal server error', error: error.message });
    }
})
// --------------- End Authenticate user ---------------


// --------------- Products ---------------
// GET ALL PRODUCTS 
ApiRouter.get("/products", async (req, res, next) => {
    try {
        const products = await db.Products.find();
        const categories = await db.Categories.find();

        const productsWithCategory = products.map(product => {
            const category = categories.find(category => category._id.toString() === product.category.toString());

            return {
                name: product.name,
                price: product.price,
                stock: product.stock,
                category: {
                    _id: category._id,
                    name: category.name,
                    description: category.description
                }
            }
        })
        return res.status(200).json(productsWithCategory);
    } catch (error) {
        return res.status(500).json({ message: 'Internal server error', error: error.message });
    }
})
// --------------- End Products ---------------

// --------------- Orders ---------------
ApiRouter.get("/orders/customer/:customerId", async (req, res, next) => {
    try {
        const { customerId } = req.params;

        const orders = await db.Orders.find({ customerId: customerId });

        const productIds = orders.flatMap(order => order.products.map(product => product.productId));
        // flatMap là phương thức của array nó sẽ trả về một array mới chứa các phần tử của các array con
        // productIds là một array chứa các productId của các product trong các order
        const products = await db.Products.find({ _id: { $in: productIds } });

        const productMap = {};

        products.forEach(product => {
            productMap[product._id.toString()] = product;
        });

        const ordersWithProducts = orders.map(order => {
            const orderProducts = order.products.map(orderProduct => {
                const product = productMap[orderProduct.productId.toString()];
                return {
                    _id: product._id,
                    name: product.name,
                    price: product.price,
                };
            });

            return {
                _id: order._id,
                orderDate: order.orderDate,
                totalPrice: order.totalPrice,
                products: orderProducts
            };
        });

        return res.status(200).json(ordersWithProducts);

    } catch (error) {
        return res.status(500).json({ message: 'Internal server error', error: error.message });
    }
})

ApiRouter.get("/orders/:orderId", async (req, res, next) => {
    try {
        const { orderId } = req.params;
        console.log(orderId);

        const order = await db.Orders.findById(orderId);

        if (!order) {
            return res.status(400).json({ message: 'Order not found' });
        }

        const customer = await db.Customers.findById(order.customerId);
        if (!customer) {
            return res.status(400).json({ message: 'Customer not found' });
        }

        const products = await db.Products.find({ _id: { $in: order.products.map(product => product.productId) } });

        const formattedProduct = products.map(product => {
            return {
                _id: product._id,
                name: product.name,
                price: product.price,
                quantity: order.products.find(orderProduct => orderProduct.productId.toString() === product._id.toString()).quantity,
            }
        })


        const formattedOrder = {
            _id: order._id,
            customer: {
                _id: customer._id,
                name: customer.name,
                email: customer.email,
            },
            products: formattedProduct,
        }

        const totalPrice = formattedProduct.reduce((total, product) => total + product.price * product.quantity, 0);

        return res.status(200).json({
            _id: order._id,
            orderDate: order.orderDate,
            customer: {
                _id: customer._id,
                name: customer.name,
                email: customer.email,
            },
            products: formattedProduct,
            totalPrice: totalPrice,
        });

    } catch (error) {
        return res.status(500).json({ message: 'Internal server error', error: error.message });
    }
})

ApiRouter.post("/orders/create", async (req, res, next) => {
    try {
        const { customerId, products } = req.body;

        if (!customerId || !products) {
            return res.status(400).json({ message: 'Customer ID and products are required' });
        }

        const customer = await db.Customers.findById(customerId);

        const productIds = products.map(product => product.productId);
        const productsData = await db.Products.find({ _id: { $in: productIds } });

        const productMap = {};
        productsData.forEach(product => {
            productMap[product._id.toString()] = product;
        });


        let totalPrice = 0;
        products.forEach(product => {
            const dbProduct = productMap[product.productId.toString()];
            totalPrice += dbProduct.price * product.quantity;
        });


        const newOrder = await db.Orders.create({
            customerId: customerId,
            products: productsData.map(product => ({
                productId: product._id,
                quantity: product.quantity,
            })),
            totalPrice: totalPrice,
            orderDate: new Date(),
        });

        await newOrder.save();

        const responseOrder = {
            _id: newOrder._id,
            orderDate: newOrder.orderDate,
            customerId: customerId,
            products: productsData.map(product => ({
                _id: product._id,
                name: product.name,
                price: product.price,
                quantity: product.quantity,
            })),
            totalPrice: totalPrice,
        }

        return res.status(200).json(responseOrder);
    } catch (error) {
        return res.status(500).json({ message: 'Internal server error', error: error.message });
    }
})
module.exports = ApiRouter;
