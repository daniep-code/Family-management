import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  getDoc,
  getDocs,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, auth } from '../firebase';
import {
  UnifiedTask,
  FamilyNote,
  FamilyMember,
  FamilyCategory,
  FamilyConfig,
} from '../types';
import {
  DEFAULT_MEMBERS,
  DEFAULT_CATEGORIES,
  INITIAL_TASKS,
  INITIAL_NOTES,
} from '../data/defaultData';
import { stripEmojis, sanitizeAvatar, cleanForFirestore } from '../utils/sanitize';

const LOCAL_STORAGE_FAMILY_ID = 'tribu_active_family_id';

// Active family workspace identifier

export function getActiveFamilyId(): string {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const urlFam = params.get('familyId');
    if (urlFam && urlFam.trim()) {
      const clean = urlFam.trim();
      localStorage.setItem(LOCAL_STORAGE_FAMILY_ID, clean);
      return clean;
    }
    const stored = localStorage.getItem(LOCAL_STORAGE_FAMILY_ID);
    if (stored && stored.trim()) return stored.trim();
  }
  const defaultId = 'family_workspace';
  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCAL_STORAGE_FAMILY_ID, defaultId);
  }
  return defaultId;
}

export function setActiveFamilyId(id: string) {
  if (typeof window !== 'undefined' && id && id.trim()) {
    localStorage.setItem(LOCAL_STORAGE_FAMILY_ID, id.trim());
  }
}

/**
 * Resolves the active family workspace for an authenticated user across all devices (PC, mobile, etc.).
 * Guarantees that logging into the same account on mobile connects to the exact same family data created on PC.
 */
export async function resolveUserActiveFamily(user: {
  uid: string;
  email?: string | null;
}): Promise<string> {
  // 1. Highest priority: URL query param (explicit share/invitation link)
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const urlFam = params.get('familyId');
    if (urlFam && urlFam.trim()) {
      const cleanFam = urlFam.trim();
      setActiveFamilyId(cleanFam);
      try {
        await setDoc(
          doc(db, 'users', user.uid),
          {
            uid: user.uid,
            email: user.email || '',
            activeFamilyId: cleanFam,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      } catch (err) {
        console.warn('Could not persist active family to user doc:', err);
      }
      return cleanFam;
    }
  }

  // 2. Fetch user profile from Firestore (synced across all user devices)
  try {
    const userDocRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userDocRef);
    if (userSnap.exists()) {
      const data = userSnap.data();
      if (
        data?.activeFamilyId &&
        typeof data.activeFamilyId === 'string' &&
        data.activeFamilyId.trim()
      ) {
        const cloudFam = data.activeFamilyId.trim();
        setActiveFamilyId(cloudFam);
        return cloudFam;
      }
    }
  } catch (err) {
    console.warn('Could not fetch user document from Firestore:', err);
  }

  // 3. Fallback: check local storage if previously saved on this device
  let targetFamilyId: string | null = null;
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(LOCAL_STORAGE_FAMILY_ID);
    if (stored && stored.trim() && stored !== 'family_workspace') {
      targetFamilyId = stored.trim();
    }
  }

  // 4. Check if existing legacy family workspace ('familia_dani_laura') exists in Firestore
  if (!targetFamilyId) {
    try {
      const legacySnap = await getDoc(doc(db, 'families', 'familia_dani_laura'));
      if (legacySnap.exists()) {
        targetFamilyId = 'familia_dani_laura';
      }
    } catch {
      // ignore
    }
  }

  // 5. If no workspace is saved, create a deterministic primary family ID based on user.uid
  // This guarantees that any user on ANY device (PC, mobile) will ALWAYS resolve to the exact same family ID!
  if (!targetFamilyId) {
    targetFamilyId = `family_${user.uid.slice(0, 16)}`;
  }

  // Save the resolved targetFamilyId to users/${user.uid} in Firestore so other devices get it immediately
  setActiveFamilyId(targetFamilyId);
  try {
    await setDoc(
      doc(db, 'users', user.uid),
      {
        uid: user.uid,
        email: user.email || '',
        activeFamilyId: targetFamilyId,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Could not save user profile:', err);
  }

  return targetFamilyId;
}

// -------------------------------------------------------------
// Real-time Listeners with Firestore
// -------------------------------------------------------------

export function subscribeToFamilyConfig(
  familyId: string,
  onUpdate: (config: FamilyConfig) => void,
  onError?: (err: any) => void
) {
  // If not authenticated, do not expose or query any family data
  if (!auth.currentUser) {
    onUpdate({
      id: familyId,
      name: 'Family Workspace',
      members: [],
      categories: [],
      invitedEmails: [],
      ownerEmail: '',
      updatedAt: new Date().toISOString(),
    });
    return () => {};
  }

  const docRef = doc(db, 'families', familyId);
  const path = `families/${familyId}`;

  return onSnapshot(
    docRef,
    (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        let parsedMembers: FamilyMember[] = [];
        let parsedCategories: FamilyCategory[] = [];
        let parsedInvited: string[] = [];

        if (typeof data.members === 'string') {
          try {
            parsedMembers = JSON.parse(data.members);
          } catch {
            parsedMembers = [];
          }
        } else if (Array.isArray(data.members)) {
          parsedMembers = data.members;
        }

        if (typeof data.categories === 'string') {
          try {
            parsedCategories = JSON.parse(data.categories);
          } catch {
            parsedCategories = [];
          }
        } else if (Array.isArray(data.categories)) {
          parsedCategories = data.categories;
        }

        if (typeof data.invitedEmails === 'string') {
          try {
            parsedInvited = JSON.parse(data.invitedEmails);
          } catch {
            parsedInvited = [];
          }
        } else if (Array.isArray(data.invitedEmails)) {
          parsedInvited = data.invitedEmails;
        }

        // Sanitize members and categories against emojis
        parsedMembers = parsedMembers.map((m) => ({
          ...m,
          name: stripEmojis(m.name || ''),
          avatar: sanitizeAvatar(m.avatar, m.name),
        }));

        parsedCategories = parsedCategories.map((c) => ({
          ...c,
          name: stripEmojis(c.name || ''),
          icon: stripEmojis(c.icon || ''),
        }));

        const config: FamilyConfig = {
          id: familyId,
          name: stripEmojis(data.name || 'Family Workspace'),
          members: parsedMembers,
          categories: parsedCategories,
          invitedEmails: parsedInvited,
          ownerEmail: data.ownerEmail || '',
          updatedAt: data.updatedAt || new Date().toISOString(),
        };

        localStorage.setItem(`family_config_${familyId}`, JSON.stringify(config));
        onUpdate(config);
      } else {
        // If document doesn't exist on Firestore yet, check if local cache has config
        const cached = typeof window !== 'undefined' ? localStorage.getItem(`family_config_${familyId}`) : null;
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            if (parsed && (parsed.members?.length > 0 || parsed.categories?.length > 0)) {
              onUpdate(parsed);
              return;
            }
          } catch {
            // ignore
          }
        }
        // Empty blank configuration on first load
        const initialConfig: FamilyConfig = {
          id: familyId,
          name: 'Family Workspace',
          members: [],
          categories: [],
          invitedEmails: [],
          ownerEmail: '',
          updatedAt: new Date().toISOString(),
        };
        onUpdate(initialConfig);
      }
    },
    (error) => {
      console.warn('Family config subscription error:', error);
      const cached = localStorage.getItem(`family_config_${familyId}`);
      if (cached) {
        try {
          onUpdate(JSON.parse(cached));
        } catch {
          onUpdate({
            id: familyId,
            name: 'Family Workspace',
            members: [],
            categories: [],
            invitedEmails: [],
            updatedAt: new Date().toISOString(),
          });
        }
      }
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeToTasks(
  familyId: string,
  onUpdate: (tasks: UnifiedTask[]) => void,
  onError?: (err: any) => void
) {
  if (!auth.currentUser) {
    onUpdate([]);
    return () => {};
  }

  const colRef = collection(db, 'families', familyId, 'tasks');
  const path = `families/${familyId}/tasks`;

  return onSnapshot(
    colRef,
    (snapshot) => {
      if (!snapshot.empty) {
        const tasks: UnifiedTask[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          let cats: string[] = [];
          if (Array.isArray(data.categories)) {
            cats = data.categories;
          } else if (typeof data.categories === 'string') {
            try {
              cats = JSON.parse(data.categories);
            } catch {
              cats = [data.category || 'cat_general'];
            }
          } else if (data.category) {
            cats = [data.category];
          }

          let rec = data.recurrence;
          if (typeof rec === 'string') {
            try {
              rec = JSON.parse(rec);
            } catch {
              rec = undefined;
            }
          }

          let compDates: string[] = [];
          if (Array.isArray(data.completedDates)) {
            compDates = data.completedDates;
          } else if (typeof data.completedDates === 'string') {
            try {
              compDates = JSON.parse(data.completedDates);
            } catch {
              compDates = [];
            }
          }

          tasks.push({
            id: doc.id,
            title: stripEmojis(data.title || ''),
            description: data.description ? stripEmojis(data.description) : undefined,
            categories: cats,
            assignedTo: data.assignedTo || '',
            priority: data.priority === 'high' ? 'high' : 'low',
            isRecurring: Boolean(data.isRecurring),
            recurrence: rec,
            date: data.date || data.dueDate,
            time: data.time || data.dueTime,
            endTime: data.endTime,
            location: data.location ? stripEmojis(data.location) : undefined,
            completed: Boolean(data.completed),
            completedDates: compDates,
            completedBy: data.completedBy,
            completedAt: data.completedAt,
            familyId: data.familyId || familyId,
            createdAt: data.createdAt || new Date().toISOString(),
            updatedAt: data.updatedAt,
          });
        });

        localStorage.setItem(`tasks_${familyId}`, JSON.stringify(tasks));
        onUpdate(tasks);
      } else {
        // Firestore is empty -> workspace is blank
        localStorage.setItem(`tasks_${familyId}`, JSON.stringify([]));
        onUpdate([]);
      }
    },
    (error) => {
      console.warn('Tasks subscription error, using cached data:', error);
      const cached = localStorage.getItem(`tasks_${familyId}`);
      if (cached) {
        try {
          onUpdate(JSON.parse(cached));
        } catch {
          onUpdate([]);
        }
      } else {
        onUpdate([]);
      }
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToNotes(
  familyId: string,
  onUpdate: (notes: FamilyNote[]) => void,
  onError?: (err: any) => void
) {
  if (!auth.currentUser) {
    onUpdate([]);
    return () => {};
  }

  const colRef = collection(db, 'families', familyId, 'notes');
  const path = `families/${familyId}/notes`;

  return onSnapshot(
    colRef,
    (snapshot) => {
      if (!snapshot.empty) {
        const notes: FamilyNote[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          let catIds: string[] = [];
          if (Array.isArray(data.categoryIds)) {
            catIds = data.categoryIds;
          } else if (data.category) {
            catIds = [data.category];
          }

          notes.push({
            id: doc.id,
            title: stripEmojis(data.title || ''),
            content: stripEmojis(data.content || ''),
            categoryIds: catIds,
            memberId: data.memberId,
            pinned: Boolean(data.pinned),
            color: data.color || 'bg-amber-50 border-amber-200 text-amber-950',
            familyId: data.familyId || familyId,
            createdAt: data.createdAt || new Date().toISOString(),
            updatedAt: data.updatedAt || new Date().toISOString(),
          });
        });
        localStorage.setItem(`notes_${familyId}`, JSON.stringify(notes));
        onUpdate(notes);
      } else {
        // Firestore is empty -> workspace is blank
        localStorage.setItem(`notes_${familyId}`, JSON.stringify([]));
        onUpdate([]);
      }
    },
    (error) => {
      console.warn('Notes subscription error:', error);
      const cached = localStorage.getItem(`notes_${familyId}`);
      if (cached) {
        try {
          onUpdate(JSON.parse(cached));
        } catch {
          onUpdate([]);
        }
      } else {
        onUpdate([]);
      }
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// -------------------------------------------------------------
// Mutation Operations (Enforce Authentication)
// -------------------------------------------------------------

function assertAuthenticated() {
  if (!auth.currentUser) {
    throw new Error('Sign-in required: You must be logged in to modify data.');
  }
}

export async function saveFamilyConfig(config: FamilyConfig) {
  assertAuthenticated();

  const cleanMembers = (config.members || []).map((m) => ({
    id: m.id,
    name: stripEmojis(m.name || ''),
    role: m.role || 'parent',
    avatar: stripEmojis(m.avatar || '').slice(0, 3) || m.name?.charAt(0).toUpperCase() || 'U',
    color: m.color || (m.role === 'parent' ? '#0d9488' : '#d97706'),
    bgLight:
      m.bgLight ||
      (m.role === 'parent'
        ? 'bg-teal-50 text-teal-800 border-teal-200'
        : 'bg-amber-50 text-amber-800 border-amber-200'),
    badge: m.badge || (m.role === 'parent' ? 'Parent' : m.role === 'child' ? 'Child' : 'Pet'),
    isPartner: Boolean(m.isPartner ?? (m.role === 'parent')),
  }));

  const cleanCategories = (config.categories || []).map((c) => ({
    id: c.id,
    name: stripEmojis(c.name || ''),
    icon: stripEmojis(c.icon || ''),
    type: c.type || 'custom',
    color: c.color || '#475569',
    bgLight: c.bgLight || 'bg-slate-50 text-slate-800 border-slate-200',
  }));

  const sanitizedConfig: FamilyConfig = {
    id: config.id,
    name: stripEmojis(config.name || 'Family Workspace'),
    members: cleanMembers,
    categories: cleanCategories,
    invitedEmails: config.invitedEmails || [],
    ownerEmail: config.ownerEmail || auth.currentUser?.email || '',
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    localStorage.setItem(`family_config_${config.id}`, JSON.stringify(sanitizedConfig));
  }

  const path = `families/${config.id}`;
  try {
    const docRef = doc(db, 'families', config.id);
    await setDoc(
      docRef,
      {
        id: sanitizedConfig.id,
        name: sanitizedConfig.name,
        members: JSON.stringify(sanitizedConfig.members),
        categories: JSON.stringify(sanitizedConfig.categories),
        invitedEmails: JSON.stringify(sanitizedConfig.invitedEmails),
        ownerEmail: sanitizedConfig.ownerEmail,
        updatedAt: sanitizedConfig.updatedAt,
      },
      { merge: true }
    );

    // Keep user's active workspace in sync in their Firestore profile
    if (auth.currentUser) {
      try {
        await setDoc(
          doc(db, 'users', auth.currentUser.uid),
          {
            uid: auth.currentUser.uid,
            email: auth.currentUser.email || '',
            activeFamilyId: sanitizedConfig.id,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      } catch (err) {
        console.warn('Could not update activeFamilyId on user doc:', err);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveTask(task: UnifiedTask) {
  assertAuthenticated();
  const path = `families/${task.familyId}/tasks/${task.id}`;
  try {
    const docRef = doc(db, 'families', task.familyId, 'tasks', task.id);
    const rawPayload = {
      id: task.id,
      title: stripEmojis(task.title || ''),
      description: task.description ? stripEmojis(task.description) : null,
      categories: JSON.stringify(task.categories || []),
      assignedTo: task.assignedTo || '',
      priority: task.priority === 'high' ? 'high' : 'low',
      isRecurring: Boolean(task.isRecurring),
      recurrence: task.recurrence ? JSON.stringify(task.recurrence) : null,
      date: task.date || null,
      time: task.time || null,
      endTime: task.endTime || null,
      location: task.location ? stripEmojis(task.location) : null,
      completed: Boolean(task.completed),
      completedDates: JSON.stringify(task.completedDates || []),
      completedBy: task.completedBy || null,
      completedAt: task.completedAt || null,
      familyId: task.familyId,
      createdAt: task.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const cleanData = cleanForFirestore(rawPayload);
    await setDoc(docRef, cleanData, { merge: true });

    // Update local storage cache
    if (typeof window !== 'undefined') {
      try {
        const cachedStr = localStorage.getItem(`tasks_${task.familyId}`);
        const cachedList: UnifiedTask[] = cachedStr ? JSON.parse(cachedStr) : [];
        const idx = cachedList.findIndex((t) => t.id === task.id);
        if (idx !== -1) {
          cachedList[idx] = task;
        } else {
          cachedList.unshift(task);
        }
        localStorage.setItem(`tasks_${task.familyId}`, JSON.stringify(cachedList));
      } catch {
        // ignore
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTask(familyId: string, taskId: string) {
  assertAuthenticated();
  const path = `families/${familyId}/tasks/${taskId}`;
  try {
    const docRef = doc(db, 'families', familyId, 'tasks', taskId);
    await deleteDoc(docRef);
    if (typeof window !== 'undefined') {
      try {
        const cachedStr = localStorage.getItem(`tasks_${familyId}`);
        if (cachedStr) {
          const list: UnifiedTask[] = JSON.parse(cachedStr);
          localStorage.setItem(
            `tasks_${familyId}`,
            JSON.stringify(list.filter((t) => t.id !== taskId))
          );
        }
      } catch {
        // ignore
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleTaskComplete(
  task: UnifiedTask,
  completedBy?: string
): Promise<UnifiedTask> {
  assertAuthenticated();
  const isNowCompleted = !task.completed;
  const updated: UnifiedTask = {
    ...task,
    completed: isNowCompleted,
    completedBy: isNowCompleted ? completedBy : undefined,
    completedAt: isNowCompleted ? new Date().toISOString() : undefined,
    updatedAt: new Date().toISOString(),
  };

  await saveTask(updated);
  return updated;
}

export async function toggleTaskCompleteDate(
  task: UnifiedTask,
  dateStr: string,
  completedBy?: string
): Promise<UnifiedTask> {
  assertAuthenticated();
  if (!task.isRecurring) {
    return toggleTaskComplete(task, completedBy);
  }

  const currentDates = task.completedDates || [];
  const isDoneOnDate = currentDates.includes(dateStr);
  const updatedDates = isDoneOnDate
    ? currentDates.filter((d) => d !== dateStr)
    : [...currentDates, dateStr];

  const updated: UnifiedTask = {
    ...task,
    completedDates: updatedDates,
    updatedAt: new Date().toISOString(),
  };

  await saveTask(updated);
  return updated;
}

export async function saveNote(note: FamilyNote) {
  assertAuthenticated();
  const path = `families/${note.familyId}/notes/${note.id}`;
  try {
    const docRef = doc(db, 'families', note.familyId, 'notes', note.id);
    const rawPayload = {
      id: note.id,
      title: stripEmojis(note.title || ''),
      content: stripEmojis(note.content || ''),
      categoryIds: note.categoryIds || [],
      memberId: note.memberId || null,
      pinned: Boolean(note.pinned),
      color: note.color || 'bg-amber-50 border-amber-200 text-amber-950',
      familyId: note.familyId,
      createdAt: note.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const cleanData = cleanForFirestore(rawPayload);
    await setDoc(docRef, cleanData, { merge: true });

    if (typeof window !== 'undefined') {
      try {
        const cachedStr = localStorage.getItem(`notes_${note.familyId}`);
        const cachedList: FamilyNote[] = cachedStr ? JSON.parse(cachedStr) : [];
        const idx = cachedList.findIndex((n) => n.id === note.id);
        if (idx !== -1) {
          cachedList[idx] = note;
        } else {
          cachedList.unshift(note);
        }
        localStorage.setItem(`notes_${note.familyId}`, JSON.stringify(cachedList));
      } catch {
        // ignore
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteNote(familyId: string, noteId: string) {
  assertAuthenticated();
  const path = `families/${familyId}/notes/${noteId}`;
  try {
    const docRef = doc(db, 'families', familyId, 'notes', noteId);
    await deleteDoc(docRef);
    if (typeof window !== 'undefined') {
      try {
        const cachedStr = localStorage.getItem(`notes_${familyId}`);
        if (cachedStr) {
          const list: FamilyNote[] = JSON.parse(cachedStr);
          localStorage.setItem(
            `notes_${familyId}`,
            JSON.stringify(list.filter((n) => n.id !== noteId))
          );
        }
      } catch {
        // ignore
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Performs an on-demand manual synchronization directly with Firestore.
 * Reloads all family configuration, tasks, and notes from cloud storage.
 */
export async function manualSyncFamily(familyId: string): Promise<{
  config: FamilyConfig | null;
  tasks: UnifiedTask[];
  notes: FamilyNote[];
}> {
  assertAuthenticated();

  // 1. Fetch config from Firestore
  let config: FamilyConfig | null = null;
  try {
    const configSnap = await getDoc(doc(db, 'families', familyId));
    if (configSnap.exists()) {
      const data = configSnap.data();
      let parsedMembers: FamilyMember[] = [];
      let parsedCategories: FamilyCategory[] = [];
      let parsedInvited: string[] = [];

      if (typeof data.members === 'string') {
        try {
          parsedMembers = JSON.parse(data.members);
        } catch {
          parsedMembers = [];
        }
      } else if (Array.isArray(data.members)) {
        parsedMembers = data.members;
      }

      if (typeof data.categories === 'string') {
        try {
          parsedCategories = JSON.parse(data.categories);
        } catch {
          parsedCategories = [];
        }
      } else if (Array.isArray(data.categories)) {
        parsedCategories = data.categories;
      }

      if (typeof data.invitedEmails === 'string') {
        try {
          parsedInvited = JSON.parse(data.invitedEmails);
        } catch {
          parsedInvited = [];
        }
      } else if (Array.isArray(data.invitedEmails)) {
        parsedInvited = data.invitedEmails;
      }

      parsedMembers = parsedMembers.map((m) => ({
        ...m,
        name: stripEmojis(m.name || ''),
        avatar: sanitizeAvatar(m.avatar, m.name),
      }));

      parsedCategories = parsedCategories.map((c) => ({
        ...c,
        name: stripEmojis(c.name || ''),
        icon: stripEmojis(c.icon || ''),
      }));

      config = {
        id: familyId,
        name: stripEmojis(data.name || 'Family Workspace'),
        members: parsedMembers,
        categories: parsedCategories,
        invitedEmails: parsedInvited,
        ownerEmail: data.ownerEmail || '',
        updatedAt: data.updatedAt || new Date().toISOString(),
      };
      if (typeof window !== 'undefined') {
        localStorage.setItem(`family_config_${familyId}`, JSON.stringify(config));
      }
    }
  } catch (err) {
    console.warn('Manual sync config error:', err);
  }

  // 2. Fetch tasks from Firestore
  const tasks: UnifiedTask[] = [];
  try {
    const tasksSnap = await getDocs(collection(db, 'families', familyId, 'tasks'));
    tasksSnap.forEach((docSnap) => {
      const data = docSnap.data();
      let cats: string[] = [];
      if (Array.isArray(data.categories)) {
        cats = data.categories;
      } else if (typeof data.categories === 'string') {
        try {
          cats = JSON.parse(data.categories);
        } catch {
          cats = [data.category || 'cat_general'];
        }
      }

      let rec = data.recurrence;
      if (typeof rec === 'string') {
        try {
          rec = JSON.parse(rec);
        } catch {
          rec = undefined;
        }
      }

      let compDates: string[] = [];
      if (Array.isArray(data.completedDates)) {
        compDates = data.completedDates;
      } else if (typeof data.completedDates === 'string') {
        try {
          compDates = JSON.parse(data.completedDates);
        } catch {
          compDates = [];
        }
      }

      tasks.push({
        id: docSnap.id,
        title: stripEmojis(data.title || ''),
        description: data.description ? stripEmojis(data.description) : undefined,
        categories: cats,
        assignedTo: data.assignedTo || '',
        priority: data.priority === 'high' ? 'high' : 'low',
        isRecurring: Boolean(data.isRecurring),
        recurrence: rec,
        date: data.date || data.dueDate,
        time: data.time || data.dueTime,
        endTime: data.endTime,
        location: data.location ? stripEmojis(data.location) : undefined,
        completed: Boolean(data.completed),
        completedDates: compDates,
        completedBy: data.completedBy,
        completedAt: data.completedAt,
        familyId: data.familyId || familyId,
        createdAt: data.createdAt || new Date().toISOString(),
        updatedAt: data.updatedAt,
      });
    });
    if (typeof window !== 'undefined') {
      localStorage.setItem(`tasks_${familyId}`, JSON.stringify(tasks));
    }
  } catch (err) {
    console.warn('Manual sync tasks error:', err);
  }

  // 3. Fetch notes from Firestore
  const notes: FamilyNote[] = [];
  try {
    const notesSnap = await getDocs(collection(db, 'families', familyId, 'notes'));
    notesSnap.forEach((docSnap) => {
      const data = docSnap.data();
      let catIds: string[] = [];
      if (Array.isArray(data.categoryIds)) catIds = data.categoryIds;
      else if (data.category) catIds = [data.category];

      notes.push({
        id: docSnap.id,
        title: stripEmojis(data.title || ''),
        content: stripEmojis(data.content || ''),
        categoryIds: catIds,
        memberId: data.memberId,
        pinned: Boolean(data.pinned),
        color: data.color || 'bg-amber-50 border-amber-200 text-amber-950',
        familyId: data.familyId || familyId,
        createdAt: data.createdAt || new Date().toISOString(),
        updatedAt: data.updatedAt || new Date().toISOString(),
      });
    });
    if (typeof window !== 'undefined') {
      localStorage.setItem(`notes_${familyId}`, JSON.stringify(notes));
    }
  } catch (err) {
    console.warn('Manual sync notes error:', err);
  }

  return { config, tasks, notes };
}
