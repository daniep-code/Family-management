import { FamilyMember, FamilyCategory, UnifiedTask, FamilyNote } from '../types';

// App starts completely blank as requested by the user:
// No default family members, no default pets, no default categories, no routines or events.
export const DEFAULT_MEMBERS: FamilyMember[] = [];

export const DEFAULT_CATEGORIES: FamilyCategory[] = [];

export const getRelativeDate = (offsetDays: number = 0): string => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
};

// Completely empty initial tasks & routines
export const INITIAL_TASKS: UnifiedTask[] = [];

// Completely empty initial notes
export const INITIAL_NOTES: FamilyNote[] = [];
