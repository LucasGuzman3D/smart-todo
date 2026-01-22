import { Router } from 'express';
import { createUser, userExists } from '../db/schema.js';

const router = Router();

// Create new user or get existing
router.post('/', (req, res) => {
  const { id } = req.body;

  if (id) {
    if (userExists(id)) {
      res.json({ id, existing: true });
    } else {
      const newId = createUser(id);
      res.json({ id: newId, existing: false });
    }
  } else {
    const newId = createUser();
    res.json({ id: newId, existing: false });
  }
});

// Check if user exists
router.get('/:id', (req, res) => {
  const exists = userExists(req.params.id);
  res.json({ exists });
});

export default router;
