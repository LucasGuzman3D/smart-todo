import type { TimeBlock, Category, Task, RescheduleResult } from '../types';

const API_BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

// Users
export async function createOrGetUser(id?: string): Promise<{ id: string; existing: boolean }> {
  return request('/users', {
    method: 'POST',
    body: JSON.stringify({ id }),
  });
}

export async function checkUserExists(id: string): Promise<{ exists: boolean }> {
  return request(`/users/${id}`);
}

// Time Blocks
export async function getTimeBlocks(userId: string): Promise<TimeBlock[]> {
  return request(`/time-blocks/${userId}`);
}

export async function createTimeBlock(userId: string, data: Omit<TimeBlock, 'id' | 'user_id' | 'created_at'>): Promise<TimeBlock> {
  return request(`/time-blocks/${userId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateTimeBlock(userId: string, id: number, data: Partial<TimeBlock>): Promise<TimeBlock> {
  return request(`/time-blocks/${userId}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteTimeBlock(userId: string, id: number): Promise<void> {
  return request(`/time-blocks/${userId}/${id}`, { method: 'DELETE' });
}

// Categories
export async function getCategories(userId: string): Promise<Category[]> {
  return request(`/categories/${userId}`);
}

export async function createCategory(userId: string, data: Omit<Category, 'id' | 'user_id' | 'created_at'>): Promise<Category> {
  return request(`/categories/${userId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateCategory(userId: string, id: number, data: Partial<Category>): Promise<Category> {
  return request(`/categories/${userId}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteCategory(userId: string, id: number): Promise<void> {
  return request(`/categories/${userId}/${id}`, { method: 'DELETE' });
}

// Tasks
export async function getTasks(userId: string): Promise<Task[]> {
  return request(`/tasks/${userId}`);
}

export async function createTask(userId: string, data: Partial<Omit<Task, 'id' | 'user_id' | 'created_at'>>): Promise<Task> {
  return request(`/tasks/${userId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateTask(userId: string, id: number, data: Partial<Task>): Promise<Task> {
  return request(`/tasks/${userId}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteTask(userId: string, id: number): Promise<void> {
  return request(`/tasks/${userId}/${id}`, { method: 'DELETE' });
}

export async function rescheduleMissedTasks(userId: string): Promise<RescheduleResult> {
  return request(`/tasks/${userId}/reschedule`, { method: 'POST' });
}
