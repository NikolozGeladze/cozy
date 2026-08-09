const mongoose = require("mongoose");

const sharedMenuItemSchema = new mongoose.Schema(
  {
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  {
    _id: false,
  }
);

const sharedMenuSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    shareId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    items: {
      type: [sharedMenuItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "At least one item is required",
      },
    },

    language: {
      type: String,
      enum: ["ge", "en", "ru"],
      default: "en",
    },

    expiresAt: {
      type: Date,
      required: true,
      index: {
        expires: 0,
      },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("SharedMenu", sharedMenuSchema);