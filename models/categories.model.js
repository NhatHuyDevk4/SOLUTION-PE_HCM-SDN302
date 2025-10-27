const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// Define schema
const categorySchema = new Schema({
    name: { type: String },
    description: { type: String },
});

const Categories = mongoose.model("Categories", categorySchema, "categories"); // Tham số thứ nhất là tên của model, tham số thứ hai là schema, tham số thứ ba là tên của collection

module.exports = Categories;
