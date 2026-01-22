import { Router } from 'express';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../db/schema.js';

const router = Router();

router.get('/:userId', (req, res) => {
  const categories = getCategories(req.params.userId);
  res.json(categories);
});

router.post('/:userId', (req, res) => {
  const { name, color, time_block_ids } = req.body;
  const category = createCategory(req.params.userId, { name, color, time_block_ids });
  res.json(category);
});

router.put('/:userId/:id', (req, res) => {
  const category = updateCategory(Number(req.params.id), req.params.userId, req.body);
  res.json(category);
});

router.delete('/:userId/:id', (req, res) => {
  deleteCategory(Number(req.params.id), req.params.userId);
  res.json({ success: true });
});

export default router;
