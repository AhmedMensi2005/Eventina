// Tells the parts of the page that show the signed-in person that their details changed.
const EVENT = "eventina:current-user-changed";

export type CurrentUserChanges = {
  firstName: string;
  lastName: string;
  email: string;
  emailVerified: boolean;
  // The address of the profile picture; null once it is removed.
  avatarUrl: string | null;
};

// Only the details that changed need to be given.
export function announceCurrentUserChanged(changes: Partial<CurrentUserChanges>) {
  window.dispatchEvent(new CustomEvent<Partial<CurrentUserChanges>>(EVENT, { detail: changes }));
}

// Returns the function that stops listening.
export function onCurrentUserChanged(listener: (changes: Partial<CurrentUserChanges>) => void) {
  const handle = (event: Event) => listener((event as CustomEvent<Partial<CurrentUserChanges>>).detail);
  window.addEventListener(EVENT, handle);
  return () => window.removeEventListener(EVENT, handle);
}
