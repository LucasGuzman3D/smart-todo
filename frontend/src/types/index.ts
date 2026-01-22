export interface TimeBlock {
  id: number;
  user_id: string;
  name: string;
  color: string;
  days_of_week: number[]; // 1-7 where 1=Monday, 7=Sunday
  start_time: string; // HH:mm
  end_time: string; // HH:mm
  created_at?: string;
}

export interface Category {
  id: number;
  user_id: string;
  name: string;
  color: string;
  time_block_ids: number[];
  created_at?: string;
}

export interface Task {
  id: number;
  user_id: string;
  title: string;
  description: string;
  category_id: number | null;
  estimated_minutes: number;
  scheduled_at: string | null;
  completed_at: string | null;
  priority: number; // 1=low, 2=medium, 3=high
  created_at?: string;
}

export interface RescheduledTask extends Task {
  old_scheduled_at: string;
}

export interface RescheduleResult {
  rescheduled: RescheduledTask[];
  count: number;
}

export type DayOfWeek = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const DAY_NAMES: Record<DayOfWeek, string> = {
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
  7: 'Sun'
};

export const FULL_DAY_NAMES: Record<DayOfWeek, string> = {
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
  7: 'Sunday'
};
