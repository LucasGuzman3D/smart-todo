import { Router } from 'express';
import { getTimeBlocks, createTimeBlock, updateTimeBlock, deleteTimeBlock } from '../db/schema.js';

const router = Router();

router.get('/:userId', (req, res) => {
  const blocks = getTimeBlocks(req.params.userId);
  res.json(blocks);
});

router.post('/:userId', (req, res) => {
  const { name, color, days_of_week, start_time, end_time } = req.body;
  const block = createTimeBlock(req.params.userId, { name, color, days_of_week, start_time, end_time });
  res.json(block);
});

router.put('/:userId/:id', (req, res) => {
  const block = updateTimeBlock(Number(req.params.id), req.params.userId, req.body);
  res.json(block);
});

router.delete('/:userId/:id', (req, res) => {
  deleteTimeBlock(Number(req.params.id), req.params.userId);
  res.json({ success: true });
});

export default router;
