const express = require("express");

const {
    loginAdmin,
    getCurrentAdmin,
    logoutAdmin,
} = require(
    "../controllers/adminController"
);

const { protectAdmin, } = require("../middleware/adminAuth");

const router = express.Router();

router.post("/login", loginAdmin);

router.get("/me", protectAdmin, getCurrentAdmin);

router.post("/logout", protectAdmin, logoutAdmin);

module.exports = router;