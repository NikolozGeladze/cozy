require("dotenv").config();

const mongoose = require("mongoose");
const Admin = require("../models/Admin");

const getAdminsFromEnv = () => {
    const admins = [];

    let index = 1;

    while (true) {
        const username =
            process.env[
                `ADMIN_${index}_USERNAME`
            ];

        const password =
            process.env[
                `ADMIN_${index}_PASSWORD`
            ];

        // Stop when both variables for the next admin are missing
        if (!username && !password) {
            break;
        }

        if (!username || !password) {
            throw new Error(
                `ADMIN_${index}_USERNAME And ADMIN_${index}_PASSWORD Must Both Be Provided`
            );
        }

        admins.push({
            username: username
                .trim()
                .toLowerCase(),
            password,
        });

        index += 1;
    }

    return admins;
};

const seedAdmins = async () => {
    try {
        await mongoose.connect(
            process.env.MONGO_URI
        );

        const admins = getAdminsFromEnv();

        if (admins.length === 0) {
            throw new Error(
                "No Admin Accounts Were Provided"
            );
        }

        for (const adminData of admins) {
            const existingAdmin =
                await Admin.findOne({
                    username:
                        adminData.username,
                }).select("+password");

            if (existingAdmin) {
                existingAdmin.password =
                    adminData.password;

                await existingAdmin.save();

                console.log(
                    `Admin Password Updated Successfully: ${existingAdmin.username}`
                );

                continue;
            }

            const admin =
                await Admin.create({
                    username:
                        adminData.username,
                    password:
                        adminData.password,
                });

            console.log(
                `Admin Created Successfully: ${admin.username}`
            );
        }

        console.log(
            "All Admin Accounts Seeded Successfully"
        );
    } catch (err) {
        console.error(
            "Error Seeding Admins:",
            err.message
        );

        process.exitCode = 1;
    } finally {
        await mongoose.connection.close();
    }
};

seedAdmins();