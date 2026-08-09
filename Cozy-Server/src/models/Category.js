const mongoose = require("mongoose");

const createTranslatedNameSchema = require(
  "../utils/translatedName"
);

const translatedCategoryNameSchema =
  createTranslatedNameSchema(
    mongoose,
    "category name",
    100
  );

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: translatedCategoryNameSchema,
      required: true,
    },

    order: {
      type: Number,
      default: 0,
      min: [0, "Category order cannot be negative"],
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

module.exports = mongoose.model("Category", categorySchema);
