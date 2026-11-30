import type { AppData, ScheduleEntry } from '../types';
import { addDaysISO, classesForDate } from './schedule';
import { validEntryTime } from './entryInput';

// Интервалы из расписания группы 111; дневные пары длиннее вечерних.
export const TIME_SLOTS = [['10:00','11:35'],['12:05','13:40'],['13:50','15:25'],['14:10','15:45'],['15:35','17:10'],['17:20','18:40'],['18:45','20:05']] as const;
export function defaultEnd(start: string, day: number): string {
  if (!validEntryTime(start)) return '';
  const slot = TIME_SLOTS.find(s => s[0] === start);
  if (slot) return slot[1];
  const [h,m] = start.split(':').map(Number);
  const end = h*60+m+(day === 6 ? 95 : 80);
  return end >= 1440 ? '' : `${String(Math.floor(end/60)).padStart(2,'0')}:${String(end%60).padStart(2,'0')}`;
}
export function entryDefaults(d: AppData, subject: string, kind: ScheduleEntry['kind'], date: string) {
  const match = (c: {subject:string;kind:string}) => c.subject.toLowerCase() === subject.trim().toLowerCase() && c.kind === kind;
  // Ближайшая будущая пара, затем последняя прошедшая того же типа.
  for (const direction of [1,-1]) {
    for (let i = direction === 1 ? 0 : 1; i <= 366; i++) {
      const hit = classesForDate(d, addDaysISO(date,i*direction)).find(match);
      if (hit) return {teacher:hit.teacher ?? '',room:hit.room ?? ''};
    }
  }
  return {teacher:'',room:''};
}
