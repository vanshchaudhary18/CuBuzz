/**
 * Get full image URL
 * If the URL is already absolute (starts with http/https), return as is
 * Otherwise, prepend the API base URL
 */
export const getImageUrl = (imageUrl) => {
  if (!imageUrl) return null;
  
  // If it's already an absolute URL, return as is
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  
  // Otherwise, prepend the API base URL
  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  return `${API_BASE_URL}${imageUrl}`;
};
