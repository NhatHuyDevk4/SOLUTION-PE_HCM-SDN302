const mongoose = require("mongoose");
// const User = require("./user.model");
const Customers = require("./customers.model");
const Categories = require("./categories.model");
const Products = require("./products.modle");
const Orders = require("./orders.model");
const db = {}

db.Customers = Customers
db.Categories = Categories
db.Products = Products
db.Orders = Orders

module.exports = db;