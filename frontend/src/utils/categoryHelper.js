/**
 * Category Helper Utilities
 * Helps resolve human-readable category names and prevents raw Mongo ObjectIds from rendering.
 */

/**
 * Returns a human-readable display name for a category value.
 * @param {string} catVal - The category ID, slug, or name stored on an item/product.
 * @param {Array} categories - Array of category objects from packagingCategories API.
 * @returns {string} Human readable category name.
 */
export const getCategoryDisplayName = (catVal, categories = []) => {
  if (!catVal) return '';

  const strVal = String(catVal).trim();

  // Try matching against categories array if available
  if (Array.isArray(categories) && categories.length > 0) {
    const matched = categories.find(c => {
      if (!c) return false;
      const cId = c.id ? String(c.id) : '';
      const cMongoId = c._id ? String(c._id) : '';
      const cName = c.name ? String(c.name).toLowerCase() : '';
      return cId === strVal || cMongoId === strVal || cName === strVal.toLowerCase();
    });

    if (matched && matched.name) {
      return matched.name;
    }
  }

  // If strVal looks like a 24-character hexadecimal Mongo ObjectId string,
  // NEVER fall back to displaying the raw ObjectId!
  if (/^[0-9a-fA-F]{24}$/.test(strVal)) {
    return '';
  }

  // If it's a slug like 'mens-wear', format it nicely
  if (strVal.includes('-')) {
    return strVal
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  // Capitalize first letter of normal text
  return strVal.charAt(0).toUpperCase() + strVal.slice(1);
};
