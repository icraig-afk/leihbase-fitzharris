import type { RecordModel } from "pocketbase";
import type { OpeningHours } from "./openingHours";

export type Location = RecordModel & {
  id: string;
  name: string;
  address: string;
  email: string;
  description: string;
  slug: string;
  active: boolean;
  opening_hours: OpeningHours;
  links: { text: string; link: string }[];
  max_reservation_days: number;
  reservation_system: "disabled" | "single" | "multiple";
  reservation_start_limit: number;
  borrow_agreement: string;
  borrow_agreement_optional: boolean;
  /** Reservations are requests, which a manager accepts or rejects */
  reservation_confirmation?: boolean;
  /** Days until managers are reminded of an unanswered request, 0 for 2 */
  confirmation_reminder_days?: number;
  /** Days until an unanswered request expires, 0 for 4 */
  confirmation_expiry_days?: number;
};
