const crypto = require("crypto");

const SharedMenu = require("../models/SharedMenu");
const Item = require("../models/Item");

const createSharedMenu = async (req, res) => {
  try {
    const {
      orderId,
      items,
      language = "en",
    } = req.body;

    if (!orderId || typeof orderId !== "string") {
      return res.status(400).json({
        message: "Order ID is required",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Please add at least one item",
      });
    }

    const cleanItems = items
      .map((selectedItem) => ({
        item: selectedItem.itemId,
        quantity: Number(selectedItem.quantity),
      }))
      .filter(
        (selectedItem) =>
          selectedItem.item &&
          Number.isInteger(selectedItem.quantity) &&
          selectedItem.quantity > 0
      );

    if (cleanItems.length !== items.length) {
      return res.status(400).json({
        message: "Some menu items are invalid",
      });
    }

    const uniqueItemIds = [
      ...new Set(
        cleanItems.map((selectedItem) =>
          String(selectedItem.item)
        )
      ),
    ];

    const existingItemsCount =
      await Item.countDocuments({
        _id: {
          $in: uniqueItemIds,
        },
        active: {
          $ne: false,
        },
      });

    if (existingItemsCount !== uniqueItemIds.length) {
      return res.status(400).json({
        message:
          "One or more selected items no longer exist",
      });
    }

    const existingSharedMenu =
      await SharedMenu.findOne({
        orderId,
      });

    // Update existing menu while keeping the same link
    if (existingSharedMenu) {
      existingSharedMenu.items = cleanItems;
      existingSharedMenu.language = language;

      // Resets expiry to three days after the latest update
      existingSharedMenu.expiresAt = new Date(
        Date.now() + 3 * 24 * 60 * 60 * 1000
      );

      await existingSharedMenu.save();

      return res.status(200).json({
        message: "Shared menu updated",
        shareId: existingSharedMenu.shareId,
        expiresAt: existingSharedMenu.expiresAt,
        alreadyExists: true,
        updated: true,
      });
    }

    const shareId =
      crypto.randomBytes(16).toString("hex");

    const expiresAt = new Date(
      Date.now() + 3 * 24 * 60 * 60 * 1000
    );

    const sharedMenu = await SharedMenu.create({
      orderId,
      shareId,
      items: cleanItems,
      language,
      expiresAt,
    });

    return res.status(201).json({
      message: "Shared menu created",
      shareId: sharedMenu.shareId,
      expiresAt: sharedMenu.expiresAt,
      alreadyExists: false,
      updated: false,
    });
  } catch (error) {
    // Protects against simultaneous requests
    if (error.code === 11000 && req.body.orderId) {
      const existingSharedMenu =
        await SharedMenu.findOne({
          orderId: req.body.orderId,
        });

      if (existingSharedMenu) {
        existingSharedMenu.items = req.body.items.map(
          (selectedItem) => ({
            item: selectedItem.itemId,
            quantity: Number(
              selectedItem.quantity
            ),
          })
        );

        existingSharedMenu.language =
          req.body.language || "en";

        existingSharedMenu.expiresAt = new Date(
          Date.now() + 3 * 24 * 60 * 60 * 1000
        );

        await existingSharedMenu.save();

        return res.status(200).json({
          message: "Shared menu updated",
          shareId: existingSharedMenu.shareId,
          expiresAt:
            existingSharedMenu.expiresAt,
          alreadyExists: true,
          updated: true,
        });
      }
    }

    console.error(
      "Create or update shared menu error:",
      error
    );

    return res.status(500).json({
      message: "Unable to save shared menu",
    });
  }
};

const getSharedMenu = async (req, res) => {
  try {
    const sharedMenu = await SharedMenu.findOne({
      shareId: req.params.shareId,
      expiresAt: {
        $gt: new Date(),
      },
    }).populate({
      path: "items.item",
      populate: {
        path: "category",
      },
    });

    if (!sharedMenu) {
      return res.status(404).json({
        message:
          "This shared menu was not found or has expired",
      });
    }

    const items = sharedMenu.items
      .filter((selectedItem) => selectedItem.item)
      .map((selectedItem) => ({
        ...selectedItem.item.toObject(),
        quantity: selectedItem.quantity,
      }));

    return res.status(200).json({
      sharedMenu: {
        shareId: sharedMenu.shareId,
        orderId: sharedMenu.orderId,
        language: sharedMenu.language,
        expiresAt: sharedMenu.expiresAt,
        items,
      },
    });
  } catch (error) {
    console.error("Get shared menu error:", error);

    return res.status(500).json({
      message: "Unable to load shared menu",
    });
  }
};

module.exports = {
  createSharedMenu,
  getSharedMenu,
};