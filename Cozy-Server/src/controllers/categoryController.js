//! -------- IMPORTS --------

const mongoose = require("mongoose");
const Category = require("../models/Category");

//! -------- VALIDATE OBJECT ID --------

const isValidObjectId = (id) =>
    mongoose.Types.ObjectId.isValid(id);

//! -------- HANDLE CONTROLLER ERRORS --------

const handleControllerError = (
    res,
    err,
    fallbackMessage
) => {
    if (
        err.name === "ValidationError" ||
        err.name === "CastError"
    ) {
        return res.status(400).json({
            message: err.message,
        });
    }

    return res.status(500).json({
        message: fallbackMessage,
        error: err.message,
    });
};

//! -------- GET ALL CATEGORIES --------

const getAllCategories = async (req, res) => {
    try {
        const categories = await Category.find().sort({
            order: 1,
            createdAt: 1,
        });

        return res.status(200).json({
            count: categories.length,
            categories,
        });
    } catch (err) {
        return handleControllerError(
            res,
            err,
            "Error Fetching Categories"
        );
    }
};

//! -------- GET CATEGORY BY ID --------

const getCategoryById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid Category ID",
            });
        }

        const category = await Category.findById(id);

        if (!category) {
            return res.status(404).json({
                message: "Category Not Found",
            });
        }

        return res.status(200).json({
            category,
        });
    } catch (err) {
        return handleControllerError(
            res,
            err,
            "Error Getting Category"
        );
    }
};

//! -------- CREATE CATEGORY --------

const createCategory = async (req, res) => {
    try {
        const { name, order, active } = req.body;

        const category = await Category.create({
            name,
            order,
            active,
        });

        return res.status(201).json({
            message: "Category Created Successfully",
            category,
        });
    } catch (err) {
        return handleControllerError(
            res,
            err,
            "Error Creating Category"
        );
    }
};

//! -------- BULK CREATE CATEGORIES --------

const bulkCreateCategories = async (req, res) => {
    try {
        const categories = req.body;

        if (
            !Array.isArray(categories) ||
            categories.length === 0
        ) {
            return res.status(400).json({
                message:
                    "Request body must be a non-empty array of categories",
            });
        }

        const preparedCategories = categories.map(
            (category, index) => ({
                name: category.name,
                order:
                    category.order === undefined
                        ? index + 1
                        : category.order,
                active:
                    category.active === undefined
                        ? true
                        : category.active,
            })
        );

        const createdCategories =
            await Category.insertMany(
                preparedCategories
            );

        return res.status(201).json({
            message: `${createdCategories.length} Categories Created Successfully`,
            count: createdCategories.length,
            categories: createdCategories,
        });
    } catch (err) {
        return handleControllerError(
            res,
            err,
            "Error Creating Categories"
        );
    }
};

//! -------- UPDATE CATEGORY --------

const updateCategory = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid Category ID",
            });
        }

        const existingCategory =
            await Category.findById(id);

        if (!existingCategory) {
            return res.status(404).json({
                message: "Category Not Found",
            });
        }

        const allowedFields = [
            "name",
            "order",
            "active",
        ];

        const updates = Object.fromEntries(
            Object.entries(req.body).filter(
                ([key]) =>
                    allowedFields.includes(key)
            )
        );

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message:
                    "No Valid Fields Provided For Update",
            });
        }

        if (updates.name) {
            updates.name = {
                ...existingCategory.name.toObject(),
                ...updates.name,
            };
        }

        const updatedCategory =
            await Category.findByIdAndUpdate(
                id,
                updates,
                {
                    new: true,
                    runValidators: true,
                }
            );

        return res.status(200).json({
            message: "Category Updated Successfully",
            category: updatedCategory,
        });
    } catch (err) {
        return handleControllerError(
            res,
            err,
            "Error Updating Category"
        );
    }
};

//! -------- DELETE CATEGORY --------

const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid Category ID",
            });
        }

        const deletedCategory =
            await Category.findByIdAndDelete(id);

        if (!deletedCategory) {
            return res.status(404).json({
                message: "Category Not Found",
            });
        }

        return res.status(200).json({
            message: "Category Deleted Successfully",
            category: deletedCategory,
        });
    } catch (err) {
        return handleControllerError(
            res,
            err,
            "Error Deleting Category"
        );
    }
};

//! -------- DELETE ALL CATEGORIES --------

const deleteAllCategories = async (req, res) => {
  try {
    const result = await Category.deleteMany({});

    res.status(200).json({
      success: true,
      message: "All categories deleted successfully.",
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete categories.",
      error: error.message,
    });
  }
};

//! -------- EXPORTS --------

module.exports = {
    getAllCategories,
    getCategoryById,
    createCategory,
    bulkCreateCategories,
    updateCategory,
    deleteCategory,
    deleteAllCategories,
};