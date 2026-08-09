const mongoose = require("mongoose");

const createTranslatedNameSchema = require(
  "../utils/translatedName"
);

const DEFAULT_ITEM_IMAGE =
  process.env.DEFAULT_ITEM_IMAGE_URL ||
  "http://localhost:5000/uploads/logo.png";

const ALLOWED_ALLERGENS = [
  "celery",
  "egg",
  "fish",
  "gluten",
  "milk",
  "nuts",
  "peanuts",
  "soya",
  "sulphite",
];

const translatedItemNameSchema =
  createTranslatedNameSchema(
    mongoose,
    "item name",
    250
  );

const itemSchema = new mongoose.Schema(
  {
    name: {
      type: translatedItemNameSchema,
      required: [
        true,
        "Item name is required",
      ],
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [
        true,
        "Category is required",
      ],
      index: true,
    },

    image: {
      type: String,
      trim: true,
      default: DEFAULT_ITEM_IMAGE,
    },

    price: {
      type: Number,
      required: [
        true,
        "Item price is required",
      ],
      min: [
        0,
        "Price cannot be negative",
      ],
    },

    allergens: {
      type: [
        {
          type: String,
          lowercase: true,
          enum: {
            values: ALLOWED_ALLERGENS,
            message:
              "{VALUE} is not a valid allergen",
          },
        },
      ],
      default: [],
    },

    active: {
      type: Boolean,
      default: true,
    },

    order: {
      type: Number,
      default: 0,
      min: [
        0,
        "Item order cannot be negative",
      ],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "Item",
  itemSchema
);