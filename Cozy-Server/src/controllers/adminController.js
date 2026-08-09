const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");

//! -------- CREATE ADMIN TOKEN --------

const createAdminToken = (adminId) => {
    return jwt.sign(
        {
            adminId,
            role: "admin",
        },
        process.env.JWT_SECRET,
        {
            expiresIn:
                process.env.JWT_EXPIRES_IN ||
                "1d",
        }
    );
};

//! -------- COOKIE OPTIONS --------

const getCookieOptions = () => {
    const clientUrl = process.env.CLIENT_URL || "";

    // In production the frontend is served over HTTPS. Detect that as well
    // as NODE_ENV so deployed auth does not silently fall back to SameSite=Lax
    // when a hosting provider does not set NODE_ENV for you.
    const isProduction =
        process.env.NODE_ENV === "production" ||
        clientUrl.startsWith("https://");

    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction
            ? "none"
            : "lax",
        maxAge: 24 * 60 * 60 * 1000,
        path: "/",
    };
};

//! -------- ADMIN LOGIN --------

const loginAdmin = async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                message:
                    "Username And Password Are Required",
            });
        }

        const normalizedUsername = username
            .trim()
            .toLowerCase();

        const admin = await Admin.findOne({
            username: normalizedUsername,
            active: true,
        }).select("+password");

        if (!admin) {
            return res.status(401).json({
                message:
                    "Invalid Username Or Password",
            });
        }

        const passwordMatches =
            await admin.comparePassword(
                password
            );

        if (!passwordMatches) {
            return res.status(401).json({
                message:
                    "Invalid Username Or Password",
            });
        }

        const token = createAdminToken(
            admin._id
        );

        res.cookie(
            "adminToken",
            token,
            getCookieOptions()
        );

        return res.status(200).json({
            message:
                "Admin Logged In Successfully",
            admin: {
                id: admin._id,
                username: admin.username,
                role: admin.role,
            },
        });
    } catch (err) {
        return res.status(500).json({
            message: "Error Logging In Admin",
            error: err.message,
        });
    }
};

//! -------- GET CURRENT ADMIN --------

const getCurrentAdmin = async (req, res) => {
    return res.status(200).json({
        authenticated: true,
        admin: {
            id: req.admin._id,
            username: req.admin.username,
            role: req.admin.role,
        },
    });
};

//! -------- ADMIN LOGOUT --------

const logoutAdmin = async (req, res) => {
    try {
        res.clearCookie(
            "adminToken",
            getCookieOptions()
        );

        return res.status(200).json({
            message:
                "Admin Logged Out Successfully",
        });
    } catch (err) {
        return res.status(500).json({
            message:
                "Error Logging Out Admin",
            error: err.message,
        });
    }
};

//! -------- EXPORTS --------

module.exports = {
    loginAdmin,
    getCurrentAdmin,
    logoutAdmin,
};