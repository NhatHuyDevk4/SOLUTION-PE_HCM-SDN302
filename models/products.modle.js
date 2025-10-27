const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// Define schema
const productSchema = new Schema({
    name: { type: String },
    price: { type: Number },
    stock: { type: Number },
    category: { type: Schema.Types.ObjectId, ref: "Categories" },
});

const Products = mongoose.model("Products", productSchema, "products");

module.exports = Products;
