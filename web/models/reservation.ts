import type { RecordModel } from "pocketbase";

export enum ReservationStatus {
  New = "new",
  Cancelled = "cancelled",
  Started = "started",
  Ended = "ended",
  Overdue = "overdue",
  /** A request, waiting for a manager to accept or reject it */
  Pending = "pending",
  Rejected = "rejected",
  /** A request nobody answered in time */
  Expired = "expired",
}

/**
 * Reservation requests, at locations with `reservation_confirmation`. Empty
 * for reservations that don't need confirmation.
 */
export type ReservationConfirmation =
  | ""
  | "pending"
  | "accepted"
  | "rejected"
  | "expired";

export type Reservation = RecordModel & {
  id: string;
  created: string;

  user: string;
  product: string;
  location: string;

  start: Date;
  end: Date;

  cancelled: boolean;
  started: boolean;
  ended: boolean;

  message: string;
  note: string;

  confirmation?: ReservationConfirmation;
  decided_at?: string;
  decided_by?: string;
  /** The manager's note to the borrower, with the decision */
  decision_note?: string;

  expand: any;
};
