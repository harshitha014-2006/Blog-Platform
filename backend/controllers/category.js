import Category from '../models/Category.js';
import { AppError } from '../middleware/error.js';

/**
 * Create a new category (Admin or Editor role required)
 */
export const createCategory = async (req, res, next) => {
  try {
    const { name, description, parentCategory } = req.body;

    const existingCategory = await Category.findOne({ name });
    if (existingCategory) {
      return next(new AppError('Category with this name already exists', 400));
    }

    if (parentCategory) {
      const parentExists = await Category.findById(parentCategory);
      if (!parentExists) {
        return next(new AppError('Parent category does not exist', 400));
      }
    }

    const newCategory = await Category.create({
      name,
      description,
      parentCategory: parentCategory || null,
    });

    res.status(201).json({
      status: 'success',
      data: { category: newCategory },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get all categories (Publicly accessible)
 */
export const getAllCategories = async (req, res, next) => {
  try {
    const categories = await Category.find()
      .populate('parentCategory', 'name slug')
      .sort('name');

    res.status(200).json({
      status: 'success',
      results: categories.length,
      data: { categories },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get category details by slug
 */
export const getCategoryBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;

    const category = await Category.findOne({ slug }).populate('parentCategory', 'name slug');
    if (!category) {
      return next(new AppError('Category not found', 404));
    }

    res.status(200).json({
      status: 'success',
      data: { category },
    });
  } catch (err) {
    next(err);
  }
};
