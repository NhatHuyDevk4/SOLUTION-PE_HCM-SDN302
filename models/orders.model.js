const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// Define schema
const orderSchema = new Schema({
    customerId: { type: Schema.Types.ObjectId, ref: "Customers" },
    products: [
        {
            productId: { type: Schema.Types.ObjectId, ref: "Products" },
            quantity: { type: Number },
        }
    ],
    totalPrice: { type: Number },
    orderDate: { type: Date, default: Date.now },
});

const Orders = mongoose.model("Orders", orderSchema, "orders"); // Tham số thứ nhất là tên của model, tham số thứ hai là schema, tham số thứ ba là tên của collection

module.exports = Orders;
