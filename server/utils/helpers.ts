// Share ID encoding (must match Java implementation)
export function encodeShareId(id: number): number {
  return ((id * 97) + 17) * 97 + 19;
}

export function decodeShareId(encodedId: number): number {
  return Math.floor((((encodedId - 19) / 97) - 17) / 97);
}

// Validate email
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Check if string is empty
export function isEmpty(str: string | null | undefined): boolean {
  return !str || str.trim().length === 0;
}

// `items.showfrom` is the giver's reveal date, and nothing else: the date from
// which the list owner may see that one of their items was donated, by whom,
// and with which message. Setting one is the exception - a donation without a
// reveal date is shown to the owner immediately. A reservation has no reveal
// date at all: the owner is never told about reservations.
export function isGiftRevealed(item: { status?: string; showfrom?: Date | string | null }): boolean {
  if (item.status !== 'S') {
    return false;
  }
  if (!item.showfrom) {
    return true;
  }
  const revealFrom = new Date(item.showfrom);
  if (Number.isNaN(revealFrom.getTime())) {
    // An unreadable date must not spoil a surprise the giver asked us to keep.
    return false;
  }
  return revealFrom <= new Date();
}

// Strip every trace of a reservation or donation so the item reads as still
// available. `showfrom` is cleared too: its mere presence would tell the owner
// that somebody bought the present.
export function redactGift<T extends Record<string, any>>(item: T): T {
  return {
    ...item,
    status: 'A',
    givenby: null,
    givenname: null,
    givencomment: null,
    givenat: null,
    showfrom: null,
    username: null
  };
}

// Accept a reveal date only as YYYY-MM-DD (the HTML date input format) so a
// malformed value cannot reach the DATE column as a zero date. Returns null for
// "no date given"; callers must reject a non-empty value that parses to null
// rather than store it, because a null date reveals the gift immediately.
export function parseRevealDate(value: unknown): string | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : value;
}
