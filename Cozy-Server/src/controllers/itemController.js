//! -------- IMPORTS --------

const mongoose = require("mongoose");

const Item = require("../models/Item");
const Category = require("../models/Category");

const cloudinary = require("../config/cloudinary");

const {
    uploadBase64Image,
} = require("../config/cloudinaryUpload");

//! -------- DEFAULT ITEM IMAGE --------

const DEFAULT_ITEM_IMAGE =
  process.env.DEFAULT_ITEM_IMAGE_URL ||
  "http://localhost:5000/uploads/logo.png";

//! -------- VALIDATE OBJECT ID --------

const isValidObjectId = (id) =>
    mongoose.Types.ObjectId.isValid(id);

//! -------- HANDLE CONTROLLER ERRORS --------

const handleControllerError = (
    res,
    err,
    fallbackMessage
) => {
    if (err.statusCode) {
        return res.status(err.statusCode).json({
            message: err.message,
        });
    }

    if (
        err.name === "ValidationError" ||
        err.name === "CastError"
    ) {
        return res.status(400).json({
            message: err.message,
        });
    }

    console.error(fallbackMessage, err);

    return res.status(500).json({
        message: fallbackMessage,
        error: err.message,
    });
};

//! -------- GET CLOUDINARY PUBLIC ID --------

const getCloudinaryPublicId = (imageUrl) => {
    if (
        !imageUrl ||
        typeof imageUrl !== "string"
    ) {
        return null;
    }

    /*
        Only try to extract a Cloudinary public ID
        from Cloudinary image URLs.
    */
    if (
        !imageUrl.includes(
            "res.cloudinary.com"
        )
    ) {
        return null;
    }

    const urlParts = imageUrl.split("/");
    const uploadIndex =
        urlParts.indexOf("upload");

    if (uploadIndex === -1) {
        return null;
    }

    let publicIdParts = urlParts.slice(
        uploadIndex + 1
    );

    /*
        Cloudinary URLs usually contain a version:

        /upload/v123456789/folder/image.jpg
    */
    if (
        publicIdParts.length > 0 &&
        /^v\d+$/.test(publicIdParts[0])
    ) {
        publicIdParts =
            publicIdParts.slice(1);
    }

    return publicIdParts
        .join("/")
        .replace(/\.[^/.]+$/, "");
};

//! -------- DELETE CLOUDINARY IMAGE --------

const deleteCloudinaryImage = async (
    imageUrl
) => {
    if (
        !imageUrl ||
        imageUrl === DEFAULT_ITEM_IMAGE
    ) {
        return;
    }

    const publicId =
        getCloudinaryPublicId(imageUrl);

    if (!publicId) {
        return;
    }

    const result =
        await cloudinary.uploader.destroy(
            publicId
        );

    console.log(
        "Cloudinary delete result:",
        result
    );
};

//! -------- GET ALL ITEMS --------

const getAllItems = async (req, res) => {
    try {
        const items = await Item.find()
            .populate("category")
            .sort({
                order: 1,
                createdAt: 1,
            });

        return res.status(200).json({
            count: items.length,
            items,
        });
    } catch (err) {
        return handleControllerError(
            res,
            err,
            "Error Fetching Items"
        );
    }
};

//! -------- GET ITEM BY ID --------

const getItemById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid Item ID",
            });
        }

        const item = await Item.findById(
            id
        ).populate("category");

        if (!item) {
            return res.status(404).json({
                message: "Item Not Found",
            });
        }

        return res.status(200).json({
            item,
        });
    } catch (err) {
        return handleControllerError(
            res,
            err,
            "Error Getting Item"
        );
    }
};

//! -------- CREATE ITEM --------

const createItem = async (req, res) => {
    try {
        const {
            name,
            category,
            image,
            price,
            allergens,
            active,
            order,
        } = req.body;

        if (
            !category ||
            !isValidObjectId(category)
        ) {
            return res.status(400).json({
                message:
                    "Invalid Category ID",
            });
        }

        const categoryExists =
            await Category.exists({
                _id: category,
            });

        if (!categoryExists) {
            return res.status(404).json({
                message:
                    "Category Not Found",
            });
        }

        /*
            image may be:

            1. A base64 data URI from the computer
            2. An HTTPS image URL
            3. Empty or undefined
        */
        let uploadedImage;

        if (
            typeof image === "string" &&
            image.trim()
        ) {
            uploadedImage =
                await uploadBase64Image(
                    image
                );
        }

        const item = await Item.create({
            name,
            category,

            /*
                When uploadedImage is undefined,
                the Item model uses its default image.
            */
            image:
                uploadedImage ||
                DEFAULT_ITEM_IMAGE,

            price,
            allergens:
                Array.isArray(allergens)
                    ? allergens
                    : [],
            active:
                active === undefined
                    ? true
                    : active,
            order:
                order === undefined
                    ? 0
                    : order,
        });

        const populatedItem =
            await Item.findById(
                item._id
            ).populate("category");

        return res.status(201).json({
            message:
                "Item Created Successfully",
            item: populatedItem,
        });
    } catch (err) {
        return handleControllerError(
            res,
            err,
            "Error Creating Item"
        );
    }
};

//! -------- BULK CREATE ITEMS --------

const bulkCreateItems = async (req, res) => {
    try {
        const items = req.body;

        if (
            !Array.isArray(items) ||
            items.length === 0
        ) {
            return res.status(400).json({
                message:
                    "Request body must be a non-empty array of items",
            });
        }

        /*
            Check that every item has a valid
            MongoDB category ObjectId.
        */
        for (let index = 0; index < items.length; index++) {
            const item = items[index];

            if (
                !item.category ||
                !isValidObjectId(item.category)
            ) {
                return res.status(400).json({
                    message:
                        `Invalid Category ID For Item At Index ${index}`,
                    item,
                });
            }
        }

        /*
            Get all unique category IDs.
        */
        const categoryIds = [
            ...new Set(
                items.map((item) =>
                    item.category.toString()
                )
            ),
        ];

        /*
            Check that all categories actually
            exist in the database.
        */
        const existingCategories =
            await Category.find({
                _id: {
                    $in: categoryIds,
                },
            }).select("_id");

        const existingCategoryIds =
            new Set(
                existingCategories.map(
                    (category) =>
                        category._id.toString()
                )
            );

        const missingCategoryIds =
            categoryIds.filter(
                (categoryId) =>
                    !existingCategoryIds.has(
                        categoryId
                    )
            );

        if (missingCategoryIds.length > 0) {
            return res.status(404).json({
                message:
                    "One Or More Categories Were Not Found",
                missingCategoryIds,
            });
        }

        /*
            Prepare every item.

            We intentionally do not upload images here.
            Missing or empty images use the default image.
        */
        const preparedItems = items.map(
            (item, index) => ({
                name: item.name,
                category: item.category,

                image:
                    typeof item.image === "string" &&
                        item.image.trim()
                        ? item.image
                        : DEFAULT_ITEM_IMAGE,

                price: item.price,

                allergens:
                    Array.isArray(item.allergens)
                        ? item.allergens
                        : [],

                active:
                    item.active === undefined
                        ? true
                        : item.active,

                order:
                    item.order === undefined
                        ? index + 1
                        : item.order,
            })
        );

        const createdItems =
            await Item.insertMany(
                preparedItems
            );

        /*
            Return items with populated categories.
        */
        const populatedItems =
            await Item.find({
                _id: {
                    $in: createdItems.map(
                        (item) => item._id
                    ),
                },
            })
                .populate("category")
                .sort({
                    order: 1,
                    createdAt: 1,
                });

        return res.status(201).json({
            message: `${createdItems.length} Items Created Successfully`,
            count: createdItems.length,
            items: populatedItems,
        });
    } catch (err) {
        return handleControllerError(
            res,
            err,
            "Error Creating Items"
        );
    }
};

//! -------- UPDATE ITEM --------

const updateItem = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid Item ID",
            });
        }

        const existingItem =
            await Item.findById(id);

        if (!existingItem) {
            return res.status(404).json({
                message: "Item Not Found",
            });
        }

        const allowedFields = [
            "name",
            "category",
            "image",
            "price",
            "allergens",
            "active",
            "order",
        ];

        const updates =
            Object.fromEntries(
                Object.entries(
                    req.body
                ).filter(([key]) =>
                    allowedFields.includes(
                        key
                    )
                )
            );

        if (
            Object.keys(updates)
                .length === 0
        ) {
            return res.status(400).json({
                message:
                    "No Valid Fields Provided For Update",
            });
        }

        //! -------- VALIDATE CATEGORY --------

        if (updates.category) {
            if (
                !isValidObjectId(
                    updates.category
                )
            ) {
                return res
                    .status(400)
                    .json({
                        message:
                            "Invalid Category ID",
                    });
            }

            const categoryExists =
                await Category.exists({
                    _id:
                        updates.category,
                });

            if (!categoryExists) {
                return res
                    .status(404)
                    .json({
                        message:
                            "Category Not Found",
                    });
            }
        }

        //! -------- MERGE TRANSLATED NAME --------

        if (updates.name) {
            const existingName =
                existingItem.name?.toObject
                    ? existingItem.name.toObject()
                    : existingItem.name;

            updates.name = {
                ...existingName,
                ...updates.name,
            };
        }

        //! -------- HANDLE NEW IMAGE --------

        let oldImageToDelete = null;

        if (Object.prototype.hasOwnProperty.call(updates, "image")) {
            if (
                typeof updates.image !==
                "string" ||
                !updates.image.trim()
            ) {
                delete updates.image;
            } else if (updates.image === existingItem.image) {

                delete updates.image;
            } else {
                const uploadedImage =
                    await uploadBase64Image(
                        updates.image
                    );

                if (
                    uploadedImage &&
                    uploadedImage !==
                    existingItem.image
                ) {
                    oldImageToDelete =
                        existingItem.image;

                    updates.image =
                        uploadedImage;
                } else {
                    delete updates.image;
                }
            }
        }

        if (
            Object.keys(updates)
                .length === 0
        ) {
            return res.status(400).json({
                message:
                    "No Changes Provided For Update",
            });
        }

        const updatedItem =
            await Item.findByIdAndUpdate(
                id,
                updates,
                {
                    new: true,
                    runValidators: true,
                }
            ).populate("category");

        if (oldImageToDelete) {
            try {
                await deleteCloudinaryImage(
                    oldImageToDelete
                );
            } catch (cloudinaryError) {
                console.error(
                    "Old image could not be deleted:",
                    cloudinaryError.message
                );
            }
        }

        return res.status(200).json({
            message:
                "Item Updated Successfully",
            item: updatedItem,
        });
    } catch (err) {
        return handleControllerError(
            res,
            err,
            "Error Updating Item"
        );
    }
};

//! -------- DELETE ITEM --------

const deleteItem = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid Item ID",
            });
        }

        const deletedItem =
            await Item.findByIdAndDelete(
                id
            );

        if (!deletedItem) {
            return res.status(404).json({
                message: "Item Not Found",
            });
        }

        try {
            await deleteCloudinaryImage(
                deletedItem.image
            );
        } catch (cloudinaryError) {
            console.error(
                "Cloudinary image could not be deleted:",
                cloudinaryError.message
            );
        }

        return res.status(200).json({
            message:
                "Item Deleted Successfully",
            item: deletedItem,
        });
    } catch (err) {
        return handleControllerError(
            res,
            err,
            "Error Deleting Item"
        );
    }
};

//! -------- DELETE ALL ITEMS --------

const deleteAllItems = async (req, res) => {
    try {
        const result = await Item.deleteMany({});

        res.status(200).json({
            success: true,
            message: "All items deleted successfully.",
            deletedCount: result.deletedCount,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to delete items.",
            error: error.message,
        });
    }
}

//! -------- REMOVE ITEM IMAGE --------

const removeItemImage = async (
    req,
    res
) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid Item ID",
            });
        }

        const item =
            await Item.findById(id);

        if (!item) {
            return res.status(404).json({
                message: "Item Not Found",
            });
        }

        if (
            !item.image ||
            item.image ===
            DEFAULT_ITEM_IMAGE
        ) {
            return res.status(400).json({
                message:
                    "Item Is Already Using The Default Image",
            });
        }

        const previousImage =
            item.image;

        item.image =
            DEFAULT_ITEM_IMAGE;

        await item.save();

        await item.populate(
            "category"
        )
        try {
            await deleteCloudinaryImage(
                previousImage
            );
        } catch (cloudinaryError) {
            console.error(
                "Cloudinary Image Could Not Be Deleted:",
                cloudinaryError.message
            );
        }

        return res.status(200).json({
            message:
                "Image Removed And Reset To Default",
            item,
        });
    } catch (err) {
        return handleControllerError(
            res,
            err,
            "Error Removing Item Image"
        );
    }
};

//! -------- EXPORTS --------

module.exports = {
    getAllItems,
    getItemById,
    createItem,
    bulkCreateItems,
    updateItem,
    deleteItem,
    deleteAllItems,
    removeItemImage,
};