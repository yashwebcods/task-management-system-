const express = require('express');
const router = express.Router();
const {
    getBrands,
    getBrandById,
    createBrand,
    bulkUpsertBrands,
    updateBrand,
    deleteBrand,
} = require('../Controller/brand.controller');

const authMiddleware = require('../middleware/auth.middleware');

router.get('/', authMiddleware, getBrands);
router.get('/:id', authMiddleware, getBrandById);
router.post('/', authMiddleware, createBrand);
router.post('/bulk', authMiddleware, bulkUpsertBrands);
router.put('/:id', authMiddleware, updateBrand);
router.delete('/:id', authMiddleware, deleteBrand);

module.exports = router;