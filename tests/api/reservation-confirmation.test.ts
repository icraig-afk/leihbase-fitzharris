import { expect, test } from "@playwright/test";
import Client from "pocketbase";
import type { Location } from "../../web/models/location";
import type { Reservation } from "../../web/models/reservation";
import { createLocation } from "../lib/location";
import { waitForMail } from "../lib/mail";
import { createProduct } from "../lib/product";
import { createUser, DEFAULT_PASSWORD } from "../lib/user";
import { getFutureDate, uniqueId } from "../lib/utils";
import { pocketbase } from "../services/pocketbase";

/*
 * Reservation requests: at locations with `reservation_confirmation`, a
 * manager of the location accepts or rejects each reservation.
 */

const DAY = 24 * 60 * 60 * 1000;

/**
 * A location whose reservations need confirmation, with a manager who gets
 * its notifications
 */
async function createConfirmationLocation() {
  const pb = await pocketbase();
  const location = await createLocation("multiple", null);
  const managerEmail = `manager-${uniqueId()}@example.com`;
  await pb.collection("location").update(location.id, {
    reservation_confirmation: true,
    notifications: [managerEmail],
    email: `house-${uniqueId()}@example.com`,
    address: "1 Fitzharris Avenue",
  });
  const manager = await createUser(managerEmail, DEFAULT_PASSWORD, "manager", [
    location.id,
  ]);
  const managerPb = await pocketbase(managerEmail, DEFAULT_PASSWORD, false);
  const product = await createProduct(location);
  return {
    location: (await pb.collection("location").getOne(location.id)) as Location,
    manager,
    managerPb,
    product,
  };
}

async function createBorrower() {
  const user = await createUser();
  const userPb = await pocketbase(user.email, DEFAULT_PASSWORD, false);
  return { user, userPb };
}

/**
 * Reserves as the borrower, from day `from` to day `to` from now
 */
function reserve(
  userPb: Client,
  userId: string,
  productId: string,
  from = 3,
  to = 5,
  extra: Record<string, unknown> = {}
) {
  return userPb.collection("reservations").create<Reservation>({
    user: userId,
    product: productId,
    start: getFutureDate(from),
    end: getFutureDate(to),
    send_confirmation: true,
    ...extra,
  });
}

/**
 * Runs the hourly request job for one location, as if it were `daysLater`
 * days from now
 */
async function processRequests(locationId: string, daysLater: number) {
  const pb = await pocketbase();
  return pb.send<{ reminded: number; expired: number }>(
    "/api/reservations/process-requests",
    {
      method: "POST",
      body: {
        location: locationId,
        now: new Date(Date.now() + daysLater * DAY).toISOString(),
      },
    }
  );
}

test.describe("reservation requests", () => {
  test("without the setting, reservations are confirmed as before", async () => {
    const location = await createLocation("multiple", null);
    const product = await createProduct(location);
    const { user, userPb } = await createBorrower();
    const reservation = await reserve(userPb, user.id, product.id);
    expect(reservation.confirmation).toBe("");
    await waitForMail(user.email, "Reservation confirmation");
  });

  test("a request waits for a manager, and holds its dates", async () => {
    const { location, manager, product } = await createConfirmationLocation();
    const { user, userPb } = await createBorrower();

    // The borrower can't skip the confirmation
    const reservation = await reserve(userPb, user.id, product.id, 3, 5, {
      confirmation: "accepted",
    });
    expect(reservation.confirmation).toBe("pending");

    const borrowerMail = await waitForMail(
      user.email,
      "Reservation request for"
    );
    expect(borrowerMail.HTML).toContain(location.name);
    const managerMail = await waitForMail(
      manager.email,
      "Reservation request:"
    );
    expect(managerMail.HTML).toContain(
      `/admin/${location.slug}/requests/${reservation.id}?decision=accept`
    );
    expect(managerMail.HTML).toContain(
      `/admin/${location.slug}/requests/${reservation.id}?decision=reject`
    );

    // The dates are held for the request
    const other = await createBorrower();
    await expect(
      reserve(other.userPb, other.user.id, product.id, 4, 6)
    ).rejects.toThrow("Overlapping_reservation.");
  });

  test("only managers of the location decide", async () => {
    const { product } = await createConfirmationLocation();
    const { user, userPb } = await createBorrower();
    const reservation = await reserve(userPb, user.id, product.id);

    // Not the borrower
    await expect(
      userPb
        .collection("reservations")
        .update(reservation.id, { confirmation: "accepted" })
    ).rejects.toThrow();

    // Not a manager of another location
    const otherLocation = await createConfirmationLocation();
    await expect(
      otherLocation.managerPb
        .collection("reservations")
        .update(reservation.id, { confirmation: "accepted" })
    ).rejects.toThrow();

    const pb = await pocketbase();
    expect(
      (await pb.collection("reservations").getOne<Reservation>(reservation.id))
        .confirmation
    ).toBe("pending");
  });

  test("accepting sends the borrower the location's contact details", async () => {
    const { location, manager, managerPb, product } =
      await createConfirmationLocation();
    const { user, userPb } = await createBorrower();
    const reservation = await reserve(userPb, user.id, product.id);

    const accepted = await managerPb
      .collection("reservations")
      .update<Reservation>(reservation.id, {
        confirmation: "accepted",
        decision_note: "Any evening <b>after 6</b> works",
      });
    expect(accepted.confirmation).toBe("accepted");
    expect(accepted.cancelled).toBe(false);
    expect(accepted.decided_by).toBe(manager.id);
    expect(accepted.decided_at).not.toBe("");
    // HTML is stripped from the note
    expect(accepted.decision_note).toBe("Any evening after 6 works");

    const mail = await waitForMail(user.email, "Reservation accepted");
    expect(mail.HTML).toContain(location.email);
    expect(mail.HTML).toContain("1 Fitzharris Avenue");
    expect(mail.HTML).toContain("Any evening after 6 works");

    // A request is decided once
    await expect(
      managerPb
        .collection("reservations")
        .update(reservation.id, { confirmation: "rejected" })
    ).rejects.toThrow("Request_already_decided.");
  });

  test("declining frees the dates", async () => {
    const { managerPb, product } = await createConfirmationLocation();
    const { user, userPb } = await createBorrower();
    const reservation = await reserve(userPb, user.id, product.id);

    const rejected = await managerPb
      .collection("reservations")
      .update<Reservation>(reservation.id, {
        confirmation: "rejected",
        decision_note: "Sorry, I'm away that week.",
      });
    expect(rejected.confirmation).toBe("rejected");
    expect(rejected.cancelled).toBe(true);

    const mail = await waitForMail(user.email, "Reservation declined");
    expect(mail.HTML).toContain("away that week");

    // Another borrower can request the same dates
    const other = await createBorrower();
    const second = await reserve(other.userPb, other.user.id, product.id);
    expect(second.confirmation).toBe("pending");
  });

  test("an unanswered request gets one reminder, then expires", async () => {
    const { location, manager, product } = await createConfirmationLocation();
    const { user, userPb } = await createBorrower();
    const reservation = await reserve(userPb, user.id, product.id, 10, 12);

    // Not yet
    expect(await processRequests(location.id, 1)).toEqual({
      reminded: 0,
      expired: 0,
    });

    // After 2 days, a reminder, only once
    expect(await processRequests(location.id, 3)).toEqual({
      reminded: 1,
      expired: 0,
    });
    expect(await processRequests(location.id, 3)).toEqual({
      reminded: 0,
      expired: 0,
    });
    await waitForMail(manager.email, "Reminder: reservation request");

    // After 4 days, it expires and frees the dates
    expect(await processRequests(location.id, 5)).toEqual({
      reminded: 0,
      expired: 1,
    });
    const pb = await pocketbase();
    const expired = await pb
      .collection("reservations")
      .getOne<Reservation>(reservation.id);
    expect(expired.confirmation).toBe("expired");
    expect(expired.cancelled).toBe(true);
    await waitForMail(user.email, "No answer to your request");
  });

  test("bookings by managers don't need confirmation", async () => {
    const { managerPb, product } = await createConfirmationLocation();
    const { user } = await createBorrower();
    const reservation = await reserve(managerPb, user.id, product.id, 3, 5, {
      location: product.location,
    });
    expect(reservation.confirmation).toBe("");
  });
});
