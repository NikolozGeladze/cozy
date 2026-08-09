const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");

const protectAdmin = async (
    req,
    res,
    next
) => {
    try {
        const token = req.cookies.adminToken;

        if (!token) {
            return res.status(401).json({
                message:
                    "Admin Authentication Required",
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const admin = await Admin.findOne({
            _id: decoded.adminId,
            active: true,
        });

        if (!admin) {
            return res.status(401).json({
                message:
                    "Admin Account Not Found Or Disabled",
            });
        }

        req.admin = admin;

        next();
    } catch (err) {
        if (
            err.name ===
            "TokenExpiredError"
        ) {
            return res.status(401).json({
                message:
                    "Admin Session Has Expired",
            });
        }

        if (
            err.name ===
            "JsonWebTokenError"
        ) {
            return res.status(401).json({
                message:
                    "Invalid Admin Authentication Token",
            });
        }

        return res.status(500).json({
            message:
                "Error Authenticating Admin",
            error: err.message,
        });
    }
};

module.exports = {
    protectAdmin,
};