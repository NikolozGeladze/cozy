const express = require("express");

const {
  getAllCategories,
  getCategoryById,
  createCategory,
  bulkCreateCategories,
  updateCategory,
  deleteCategory,
  deleteAllCategories,
} = require(
  "../controllers/categoryController"
);

const {
  protectAdmin,
} = require("../middleware/adminAuth");

const router = express.Router();

//! -------- PUBLIC ROUTES --------

router.get("/", getAllCategories);
router.get("/:id", getCategoryById);

//! -------- ADMIN ONLY ROUTES --------

router.post("/bulk", protectAdmin, bulkCreateCategories);
router.post("/", protectAdmin, createCategory)
router.patch("/:id", protectAdmin, updateCategory);
router.delete("/all", protectAdmin, deleteAllCategories);
router.delete("/:id", protectAdmin, deleteCategory);

module.exports = router;