/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { addDays } from './utils/date';

export interface DayTrackerState {
  // Map of date string 'YYYY-MM-DD' to subject list [sub1, sub2, sub3]
  // Subject names propagate forward chronologically
  subjects: Record<string, [string, string, string]>;
  
  // Map of date string 'YYYY-MM-DD' to studied pages [p1, p2, p3] for New Study
  pages: Record<string, [string, string, string]>;
  
  // Map of key '${sourceDateStr}_${interval}_${slotIndex}' to boolean completion status
  // interval is 3 (for Day 3 revision, due +2 days), 7 (Day 7, due +6 days), or 21 (Day 21, due +20 days)
  completedRevisions: Record<string, boolean>;
}

export interface RevisionItem {
  sourceDateStr: string;
  dueDateStr: string;
  slotIndex: number;
  subjectName: string;
  pages: string;
  interval: 3 | 7 | 21; // Day 3, 7, 21
  completed: boolean;
  key: string;
}

// Spaced repetition intervals relative to Day 1 (which is Day 0 offset)
// Day 1: New study (offset 0)
// Day 3: Revision 1 (offset +2 days)
// Day 7: Revision 2 (offset +6 days)
// Day 21: Revision 3 (offset +20 days)
export const REVISION_INTERVALS = [
  { day: 3, offset: 2, label: 'Day 3 Revision' },
  { day: 7, offset: 6, label: 'Day 7 Revision' },
  { day: 21, offset: 20, label: 'Day 21 Revision' }
] as const;

/**
 * Resolves the subject names for a given date.
 * If the date has explicit subject edits, uses them.
 * Otherwise, finds the latest date before the given date that has subject edits.
 * Defaults to ["Subject A", "Subject B", "Subject C"] if none found.
 */
export function resolveSubjectsForDate(
  dateStr: string,
  subjectsMap: Record<string, [string, string, string]>
): [string, string, string] {
  const keys = Object.keys(subjectsMap).sort();
  let bestKey = '';
  
  for (const key of keys) {
    if (key <= dateStr) {
      bestKey = key;
    } else {
      break;
    }
  }
  
  if (bestKey && subjectsMap[bestKey]) {
    return subjectsMap[bestKey];
  }
  
  return ['Subject 1', 'Subject 2', 'Subject 3'];
}

/**
 * Computes all spaced repetition revisions due on a given date.
 */
export function getRevisionsForDate(
  dateStr: string,
  state: DayTrackerState
): RevisionItem[] {
  const list: RevisionItem[] = [];
  
  for (const item of REVISION_INTERVALS) {
    const sourceDateStr = addDays(dateStr, -item.offset);
    const sourcePages = state.pages[sourceDateStr];
    
    if (sourcePages) {
      const sourceSubjects = resolveSubjectsForDate(sourceDateStr, state.subjects);
      
      for (let i = 0; i < 3; i++) {
        const pagesValue = sourcePages[i]?.trim();
        // Only a valid revision if page info was actually entered!
        if (pagesValue) {
          const key = `${sourceDateStr}_${item.day}_${i}`;
          const completed = !!state.completedRevisions[key];
          
          list.push({
            sourceDateStr,
            dueDateStr: dateStr,
            slotIndex: i,
            subjectName: sourceSubjects[i],
            pages: pagesValue,
            interval: item.day,
            completed,
            key,
          });
        }
      }
    }
  }
  
  return list;
}

