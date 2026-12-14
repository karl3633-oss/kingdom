// Screen-lock password for shared classroom PCs. Kept per browser; there is deliberately no default.
const STORAGE_KEY = 'class_kingdom_teacher_pin';

export const PIN_MIN_LENGTH = 4;
export const PIN_MAX_LENGTH = 6;

export const getTeacherPin = (): string | null => {
  try {
    return localStorage.getItem(STORAGE_KEY) || null;
  } catch {
    return null;
  }
};

/** Returns false when the password is too short or the browser refuses to store it. */
export const saveTeacherPin = (pin: string): boolean => {
  const value = pin.trim();
  if (value.length < PIN_MIN_LENGTH || value.length > PIN_MAX_LENGTH) return false;
  try {
    localStorage.setItem(STORAGE_KEY, value);
    return true;
  } catch {
    return false;
  }
};

// Remembers that the teacher handed this browser to students, so a reload or
// picking the class again does not reopen the teacher screen.
const STUDENT_VIEW_KEY = 'class_kingdom_student_view';

export const isStudentViewLocked = (): boolean => {
  try {
    return localStorage.getItem(STUDENT_VIEW_KEY) === '1';
  } catch {
    return false;
  }
};

export const setStudentViewLocked = (locked: boolean) => {
  try {
    if (locked) localStorage.setItem(STUDENT_VIEW_KEY, '1');
    else localStorage.removeItem(STUDENT_VIEW_KEY);
  } catch {
    // Storage is blocked; the lock then lasts only until the page reloads.
  }
};
