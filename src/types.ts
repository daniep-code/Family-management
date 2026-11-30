export type MemberRole = 'parent' | 'child' | 'pet';

export interface FamilyMember {
  id: string;
  name: string;
  role: MemberRole;
  avatar: string; // emoji or icon
  color: string;
  bgLight: string;
  badge: string;
  isPartner?: boolean; // True for parents who share chore assignments
  email?: string;
}

export type CategoryType = 'child' | 'pet' | 'home' | 'custom';

export interface FamilyCategory {
  id: string;
  name: string;
  icon: string;
  type: CategoryType;
  color: string;
  bgLight: string;
}

export type Priority = 'low' | 'high'; // low = standard dedication, high = high dedication / weight

export type RecurrenceType = 'daily' | 'weekdays' | 'weekly' | 'custom';

export interface RecurrenceConfig {
  type: RecurrenceType;
  customDays?: string[]; // e.g. ['Mon', 'Wed', 'Fri']
  customIntervalDays?: number;
  notes?: string;
}

export interface UnifiedTask {
  id: string;
  title: string;
  description?: string;
  categories: string[]; // Category IDs
  assignedTo: string; // Parent memberId
  priority: Priority; // 'low' or 'high' dedication
  isRecurring: boolean; // True = routine; False = one-off
  recurrence?: RecurrenceConfig;
  date?: string; // YYYY-MM-DD
  time?: string; // HH:mm
  endTime?: string; // HH:mm
  location?: string;
  completed: boolean; // One-off task completion
  completedDates?: string[]; // YYYY-MM-DD dates where recurring routine was completed!
  completedBy?: string;
  completedAt?: string;
  familyId: string;
  createdAt: string;
  updatedAt?: string;
}

export interface FamilyNote {
  id: string;
  title: string;
  content: string;
  categoryIds?: string[];
  memberId?: string;
  pinned: boolean;
  color: string;
  familyId: string;
  createdAt: string;
  updatedAt?: string;
}

export interface FamilyConfig {
  id: string;
  name: string;
  members: FamilyMember[];
  categories: FamilyCategory[];
  invitedEmails: string[];
  ownerEmail?: string;
  updatedAt: string;
}
