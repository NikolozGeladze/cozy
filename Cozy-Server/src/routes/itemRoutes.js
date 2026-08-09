const express = require("express");

const {
  getAllItems,
  getItemById,
  createItem,
  bulkCreateItems,
  updateItem,
  deleteItem,
  deleteAllItems,
  removeItemImage,
} = require(
  "../controllers/itemController"
);

const { protectAdmin, } = require("../middleware/adminAuth");

const router = express.Router();

//! -------- PUBLIC ROUTES --------
router.get("/", getAllItems);
router.get("/:id", getItemById);

//! -------- ADMIN ONLY ROUTES --------

router.post("/", protectAdmin, createItem);
router.post("/bulk", protectAdmin, bulkCreateItems);
router.patch("/:id/remove-image", protectAdmin, removeItemImage);
router.patch("/:id", protectAdmin, updateItem);
router.delete("/all", protectAdmin, deleteAllItems);
router.delete("/:id", protectAdmin, deleteItem);

module.exports = router;