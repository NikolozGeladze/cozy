const express = require("express");

const {
  createSharedMenu,
  getSharedMenu,
} = require("../controllers/sharedMenuController");

const router = express.Router();

router.post("/", createSharedMenu);
router.get("/:shareId", getSharedMenu);

module.exports = router;