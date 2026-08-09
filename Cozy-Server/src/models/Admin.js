const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const adminSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: [
                true,
                "Admin Username Is Required",
            ],
            unique: true,
            lowercase: true,
            trim: true,
            minlength: [
                3,
                "Admin Username Must Contain At Least 3 Characters",
            ],
            maxlength: [
                50,
                "Admin Username Cannot Exceed 50 Characters",
            ],
        },

        password: {
            type: String,
            required: [
                true,
                "Admin Password Is Required",
            ],
            minlength: [
                8,
                "Admin Password Must Contain At Least 8 Characters",
            ],
            select: false,
        },

        role: {
            type: String,
            enum: ["admin"],
            default: "admin",
        },

        active: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

adminSchema.pre("save", async function () {
    if (!this.isModified("password")) {
        return;
    }

    this.password = await bcrypt.hash(
        this.password,
        12
    );
});

adminSchema.methods.comparePassword =
    async function (enteredPassword) {
        return bcrypt.compare(
            enteredPassword,
            this.password
        );
    };

module.exports = mongoose.model(
    "Admin",
    adminSchema
);