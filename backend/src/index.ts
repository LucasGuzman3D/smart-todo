import express from 'express';
import cors from 'cors';
import usersRouter from './routes/users.js';
import timeBlocksRouter from './routes/timeBlocks.js';
import categoriesRouter from './routes/categories.js';
import tasksRouter from './routes/tasks.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use('/api/users', usersRouter);
app.use('/api/time-blocks', timeBlocksRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/tasks', tasksRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
