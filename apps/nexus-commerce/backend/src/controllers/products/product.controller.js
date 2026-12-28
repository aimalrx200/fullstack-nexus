// apps/nexus-commerce/backend/src/controllers/products/product.controller.js

import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { Product, Variant } from "#models/index.js";
import { asyncHandler } from "#utils/asyncHandler.js";
import { uploadImage } from "#services/imageService.js";
import { getLiveExchangeRates } from "#services/currencyService.js";

/**
 * Public Product Catalog Directory with Text Search & Attached Variants
 * GET /api/v1/products
 */
export const getProducts = asyncHandler(async (req, res) => {
  const {
    category,
    search,
    minPrice,
    maxPrice,
    isFeatured,
    sort,
    page = 1,
    limit = 12,
  } = req.query;

  const matchStage = { isArchived: false };

  if (category && category !== "All") {
    matchStage.category = category;
  }

  if (isFeatured === "true" || isFeatured === true) {
    matchStage.isFeatured = true;
  }

  if (search && search.trim()) {
    matchStage.$text = { $search: search.trim() };
  }

  if (minPrice || maxPrice) {
    matchStage.basePriceUSD = {};
    if (minPrice) matchStage.basePriceUSD.$gte = Number(minPrice);
    if (maxPrice) matchStage.basePriceUSD.$lte = Number(maxPrice);
  }

  let sortStage = { createdAt: -1 };
  if (sort === "price-low") sortStage = { basePriceUSD: 1 };
  if (sort === "price-high") sortStage = { basePriceUSD: -1 };
  if (sort === "rating") sortStage = { rating: -1 };

  const parsedPage = Math.max(1, Number(page));
  const parsedLimit = Math.min(50, Math.max(1, Number(limit)));
  const skip = (parsedPage - 1) * parsedLimit;

  const [result, totalCount, categories] = await Promise.all([
    Product.aggregate([
      { $match: matchStage },
      { $sort: sortStage },
      { $skip: skip },
      { $limit: parsedLimit },
      {
        $lookup: {
          from: "variants",
          localField: "_id",
          foreignField: "productId",
          as: "variants",
        },
      },
    ]),
    Product.countDocuments(matchStage),
    Product.distinct("category", { isArchived: false }),
  ]);

  return res.status(200).json({
    success: true,
    products: result,
    categories,
    pagination: {
      total: totalCount,
      page: parsedPage,
      pages: Math.ceil(totalCount / parsedLimit),
      hasMore: parsedPage * parsedLimit < totalCount,
    },
  });
});

/**
 * Public Product Detail — accepts BOTH slug and ObjectId
 * GET /api/v1/products/:slug
 *
 * ⚡ StockTicker polls /products/:productId (ObjectId). Earlier this route
 * was slug-only — every StockTicker poll 404'd. Now it accepts both.
 *
 * Also attaches `aggregatedStock` + `variants` on the product object so
 * StockTicker can read `product.aggregatedStock` directly (its primary
 * resolution path) and `product.variants.reduce(...)` as fallback.
 */
export const getProductBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;

  // Accept an ObjectId in the :slug position (e.g., /products/6b27eb60...)
  const isObjectId = mongoose.Types.ObjectId.isValid(slug);

  const product = await Product.findOne({
    ...(isObjectId ? { _id: slug } : { slug }),
    isArchived: false,
  });

  if (!product) {
    return res
      .status(404)
      .json({ success: false, message: "Product not found." });
  }

  const variants = await Variant.find({ productId: product._id }).sort({
    priceOverrideUSD: 1,
  });

  const aggregatedStock = variants.reduce(
    (sum, v) => sum + (typeof v.stock === "number" ? v.stock : 0),
    0,
  );

  const productObj = product.toObject();
  productObj.aggregatedStock = aggregatedStock;
  productObj.variants = variants;

  return res.status(200).json({
    success: true,
    product: productObj,
    variants,
    aggregatedStock,
  });
});

/**
 * Public Product Detail by ID
 * GET /api/v1/products/id/:productId
 */
export const getProductById = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findById(productId);
  if (!product) {
    return res
      .status(404)
      .json({ success: false, message: "Product not found." });
  }

  const variants = await Variant.find({ productId: product._id });
  const aggregatedStock = variants.reduce(
    (sum, v) => sum + (typeof v.stock === "number" ? v.stock : 0),
    0,
  );

  const productObj = product.toObject();
  productObj.aggregatedStock = aggregatedStock;
  productObj.variants = variants;

  return res.status(200).json({
    success: true,
    product: productObj,
    variants,
    aggregatedStock,
  });
});

/**
 * Create a new product catalog item
 * POST /api/v1/products
 */
export const createProduct = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category,
    tags,
    basePriceUSD,
    basePricePKR,
    isFeatured,
    video,
  } = req.body;

  const cleanTitle = title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const slugBase = cleanTitle || "item";
  const uniqueSuffix = `${Date.now().toString().slice(-6)}-${randomBytes(2).toString("hex")}`;
  const slug = `${slugBase}-${uniqueSuffix}`;

  let images = [];
  if (req.files && req.files.length > 0) {
    images = await Promise.all(
      req.files.map(async (file, index) => {
        const uploaded = await uploadImage(file.buffer, "products/images");
        return {
          url: uploaded.url,
          publicId: uploaded.publicId,
          alt: `${title} image ${index + 1}`,
          isPrimary: index === 0,
        };
      }),
    );
  }

  const product = await Product.create({
    title: title.trim(),
    slug,
    description: description.trim(),
    category,
    tags: tags || [],
    basePriceUSD,
    basePricePKR,
    isFeatured: Boolean(isFeatured),
    images,
    video: video?.url ? video : null,
  });

  return res.status(201).json({
    success: true,
    message: `Product "${product.title}" created successfully.`,
    product,
  });
});

/**
 * Update an existing product
 * PATCH /api/v1/products/:productId
 */
export const updateProduct = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findByIdAndUpdate(
    productId,
    { $set: req.body },
    { returnDocument: "after" },
  );
  if (!product) {
    return res
      .status(404)
      .json({ success: false, message: "Product not found." });
  }
  return res.status(200).json({ success: true, product });
});

/**
 * Soft Archive Product
 * DELETE /api/v1/products/:productId
 */
export const archiveProduct = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findByIdAndUpdate(
    productId,
    { $set: { isArchived: true } },
    { returnDocument: "after" },
  );
  if (!product) {
    return res
      .status(404)
      .json({ success: false, message: "Product not found." });
  }
  return res
    .status(200)
    .json({ success: true, message: "Product archived successfully." });
});

/**
 * Public Exchange Rates Endpoint for Storefront Currency Switcher
 * GET /api/v1/products/rates
 */
export const getExchangeRates = asyncHandler(async (req, res) => {
  const ratesData = await getLiveExchangeRates();
  return res.status(200).json({
    success: true,
    ...ratesData,
  });
});

/**
 * Batch product lookup by IDs
 * POST /api/v1/products/batch
 */
export const getProductsBatch = asyncHandler(async (req, res) => {
  const { ids = [] } = req.body;
  if (!Array.isArray(ids) || ids.length > 50) {
    return res.status(400).json({ success: false, message: "Invalid ids." });
  }
  const products = await Product.find({ _id: { $in: ids } }).lean();
  return res.json({ success: true, products });
});
