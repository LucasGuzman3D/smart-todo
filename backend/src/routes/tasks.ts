import { Router } from 'express';
import { getTasks, getTask, createTask, updateTask, deleteTask, getMissedTasks, getCategories, getTimeBlocks } from '../db/schema.js';

const router = Router();

router.get('/:userId', (req, res) => {
  const tasks = getTasks(req.params.userId);
  res.json(tasks);
});

router.get('/:userId/missed', (req, res) => {
  const tasks = getMissedTasks(req.params.userId);
  res.json(tasks);
});

router.post('/:userId', (req, res) => {
  const task = createTask(req.params.userId, req.body);
  res.json(task);
});

router.put('/:userId/:id', (req, res) => {
  const task = updateTask(Number(req.params.id), req.params.userId, req.body);
  res.json(task);
});

router.delete('/:userId/:id', (req, res) => {
  deleteTask(Number(req.params.id), req.params.userId);
  res.json({ success: true });
});

// Auto-reschedule missed tasks
router.post('/:userId/reschedule', (req, res) => {
  const userId = req.params.userId;
  const missedTasks = getMissedTasks(userId);
  const categories = getCategories(userId);
  const timeBlocks = getTimeBlocks(userId);

  const rescheduled: any[] = [];
  const now = new Date();

  for (const task of missedTasks as any[]) {
    const category = categories.find((c: any) => c.id === task.category_id);
    if (!category) {
      // No category - reschedule to tomorrow same time
      const oldDate = new Date(task.scheduled_at);
      const newDate = new Date(now);
      newDate.setDate(newDate.getDate() + 1);
      newDate.setHours(oldDate.getHours(), oldDate.getMinutes(), 0, 0);

      updateTask(task.id, userId, { scheduled_at: newDate.toISOString() });
      rescheduled.push({ ...task, old_scheduled_at: task.scheduled_at, scheduled_at: newDate.toISOString() });
      continue;
    }

    // Find valid time blocks for this category
    const validBlocks = timeBlocks.filter((b: any) =>
      category.time_block_ids.includes(b.id)
    );

    if (validBlocks.length === 0) {
      // No valid blocks - skip
      continue;
    }

    // Find next available slot
    const newSlot = findNextAvailableSlot(now, validBlocks, task.estimated_minutes || 30);
    if (newSlot) {
      updateTask(task.id, userId, { scheduled_at: newSlot.toISOString() });
      rescheduled.push({ ...task, old_scheduled_at: task.scheduled_at, scheduled_at: newSlot.toISOString() });
    }
  }

  res.json({ rescheduled, count: rescheduled.length });
});

function findNextAvailableSlot(from: Date, timeBlocks: any[], durationMinutes: number): Date | null {
  const maxDaysToSearch = 14;

  for (let dayOffset = 0; dayOffset < maxDaysToSearch; dayOffset++) {
    const checkDate = new Date(from);
    checkDate.setDate(checkDate.getDate() + dayOffset);
    const dayOfWeek = checkDate.getDay(); // 0 = Sunday

    for (const block of timeBlocks) {
      // Check if this block applies to this day
      // days_of_week: [1,2,3,4,5] means Mon-Fri (1=Mon, 7=Sun)
      const blockDays = block.days_of_week;
      const adjustedDay = dayOfWeek === 0 ? 7 : dayOfWeek; // Convert Sunday from 0 to 7

      if (!blockDays.includes(adjustedDay)) continue;

      // Parse block times
      const [startHour, startMin] = block.start_time.split(':').map(Number);
      const [endHour, endMin] = block.end_time.split(':').map(Number);

      // Create potential start time
      const slotStart = new Date(checkDate);
      slotStart.setHours(startHour, startMin, 0, 0);

      // If this is today, make sure the slot is in the future
      if (dayOffset === 0 && slotStart <= from) {
        // Try to start from current time if within block
        slotStart.setTime(from.getTime());
        slotStart.setMinutes(slotStart.getMinutes() + 5); // Add 5 min buffer
        slotStart.setSeconds(0, 0);

        // Check if still within block
        const blockEnd = new Date(checkDate);
        blockEnd.setHours(endHour, endMin, 0, 0);

        if (slotStart >= blockEnd) continue; // Block already passed
      }

      // Check if there's enough time in this block
      const blockEnd = new Date(checkDate);
      blockEnd.setHours(endHour, endMin, 0, 0);

      const availableMinutes = (blockEnd.getTime() - slotStart.getTime()) / (1000 * 60);
      if (availableMinutes >= durationMinutes) {
        return slotStart;
      }
    }
  }

  return null;
}

export default router;
