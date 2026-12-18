export interface Guest {
  /** Ticket ID, e.g. NEO-7KQ2M. Also the guest's identity. */
  id: string;
  fullName: string;
  /** Digits only, as typed (08…). */
  phone: string;
  email?: string;
  registeredAt: string;
  checkedInAt?: string;
}
