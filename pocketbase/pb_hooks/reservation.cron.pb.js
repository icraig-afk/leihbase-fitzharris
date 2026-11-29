/// <reference path="../pb_data/types.d.ts" />

// */1 * * * * - every whole minute
// 0 12 * * * - every day at 12:00
cronAdd("reservation-reminder", "0 12 * * *", () => {
  /** @type {typeof import('./lib/location')} */
  const { sendReminders } = require(`${__hooks}/lib/location`);
  console.log(`[cron/reservation-reminder] start`);

  // Get active locations
  const locations = $app.findRecordsByFilter(
    "location",
    "active = true",
    "",
    -1,
    0
  );
  console.log(
    `[cron/reservation-reminder] found ${locations.length} locations`
  );

  locations.forEach((location) => {
    if (location) {
      sendReminders(location, "start");
    }
  });

  locations.forEach((location) => {
    if (location) {
      sendReminders(location, "end");
    }
  });
});

// Every hour: remind managers of unanswered reservation requests, and expire
// requests nobody answered in time
cronAdd("reservation-requests", "0 * * * *", () => {
  /** @type {typeof import('./lib/reservationConfirmation')} */
  const { processPendingRequests } = require(
    `${__hooks}/lib/reservationConfirmation`
  );
  try {
    const { reminded, expired } = processPendingRequests();
    if (reminded + expired > 0) {
      console.log(
        `[cron/reservation-requests] reminded ${reminded}, expired ${expired}`
      );
    }
  } catch (e) {
    console.error("[cron/reservation-requests] failed:", e);
  }
});

/**
 * Runs the hourly request job now, optionally as if it were a later time
 * (`now`, an ISO date), and for one `location` only. Superusers only, e.g. for
 * tests.
 */
routerAdd(
  "POST",
  "/api/reservations/process-requests",
  (e) => {
    /** @type {typeof import('./lib/reservationConfirmation')} */
    const { processPendingRequests } = require(
      `${__hooks}/lib/reservationConfirmation`
    );
    const body = e.requestInfo().body;
    const now = body.now ? new Date(String(body.now)) : new Date();
    if (isNaN(now.getTime())) {
      throw new BadRequestError("Invalid_date.");
    }
    return e.json(
      200,
      processPendingRequests(now, body.location ? String(body.location) : "")
    );
  },
  $apis.requireSuperuserAuth()
);
