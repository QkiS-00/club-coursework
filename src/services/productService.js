const prisma = require('../db');

async function deleteProduct(productId) {
  const product = await prisma.product.findUnique({ where: { product_id: productId } });
  if (!product) throw new Error('Product not found');

  const sales = await prisma.session_product.count({ where: { product_id: productId } });
  if (sales > 0) throw new Error('Product has sales and cannot be deleted');

  return prisma.product.delete({ where: { product_id: productId } });
}

module.exports = { deleteProduct };