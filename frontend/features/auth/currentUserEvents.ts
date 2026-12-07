// Tells the parts of the page that show the signed-in person that their details changed.
const EVENT = "eventina:current-user-changed";

export type CurrentUserChanges = { firstName: string; lastName: string; email: string; emailVerified: boolean };

export function announceCurrentUserChanged(changes: CurrentUserChanges) {
  window.dispatchEvent(new CustomEvent<CurrentUserChanges>(EVENT, { detail: changes }));
}

// Returns the function that stops listening.
export function onCurrentUserChanged(listener: (changes: CurrentUserChanges) => void) {
  const handle = (event: Event) => listener((event as CustomEvent<CurrentUserChanges>).detail);
  window.addEventListener(EVENT, handle);
  return () => window.removeEventListener(EVENT, handle);
}
