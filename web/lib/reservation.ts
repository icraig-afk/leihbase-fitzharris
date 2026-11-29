import { DateTime } from "luxon";
import { ReservationStatus, type Reservation } from "../models/reservation";

const startOfToday = DateTime.now().startOf("day");
const endOfToday = DateTime.now().startOf("day");

export function isToday(reservation: {
  start: string | Date;
  end: string | Date;
}): boolean {
  return (
    DateTime.fromJSDate(new Date(reservation.start)).startOf("day") <=
      startOfToday &&
    DateTime.fromJSDate(new Date(reservation.end)).startOf("day") >= endOfToday
  );
}

export function getReservationStatus(reservation: Reservation) {
  if (reservation.cancelled) {
    // Rejected and expired requests are also cancelled, to free their dates
    if (reservation.confirmation === "rejected") {
      return ReservationStatus.Rejected;
    }
    if (reservation.confirmation === "expired") {
      return ReservationStatus.Expired;
    }
    return ReservationStatus.Cancelled;
  }
  if (reservation.confirmation === "pending") return ReservationStatus.Pending;
  if (reservation.ended) return ReservationStatus.Ended;
  if (reservation.started) {
    if (new Date(reservation.end) < startOfToday.toJSDate()) {
      return ReservationStatus.Overdue;
    }
    return ReservationStatus.Started;
  }
  return ReservationStatus.New;
}

/**
 * If a reservation is closed without being borrowed: cancelled, rejected or
 * expired
 */
export function isClosed(status: ReservationStatus | null | undefined) {
  return (
    status === ReservationStatus.Cancelled ||
    status === ReservationStatus.Rejected ||
    status === ReservationStatus.Expired
  );
}
