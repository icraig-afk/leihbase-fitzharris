/// <reference path="../../pb_data/types.d.ts" />
/// <reference path="../types.d.ts" />

// Reservation requests: at locations with `reservation_confirmation`, a
// reservation is a request, which a manager of the location accepts or
// rejects. Unanswered requests are reminded, then expire.
//
// Rejected and expired requests are also cancelled, so every availability check
// (which skips cancelled reservations) frees their dates.

const DEFAULT_REMINDER_DAYS = 2;
const DEFAULT_EXPIRY_DAYS = 4;
const DAY = 24 * 60 * 60 * 1000;

/**
 * If reservations at a location are requests, which a manager decides on
 * @param {core.Record} location
 * @returns {boolean}
 */
function needsConfirmation(location) {
  return location.getBool("reservation_confirmation");
}

/**
 * If a user may decide on requests at a location: admins, and managers of the
 * location
 * @param {core.Record | null | undefined} user
 * @param {string} locationId
 * @returns {boolean}
 */
function canDecide(user, locationId) {
  if (!user) return false;
  if (user.getString("role") === "admin") return true;
  return user.getStringSlice("manager_locations").indexOf(locationId) !== -1;
}

/**
 * @param {core.Record} record
 * @param {string} field
 * @returns {Date}
 */
function getDate(record, field) {
  return new Date(record.getString(field).replace(" ", "T"));
}

/**
 * The start date of a reservation, at midnight UTC
 * @param {core.Record} reservation
 * @returns {Date}
 */
function getStart(reservation) {
  return new Date(reservation.getString("start").split(" ")[0]);
}

/**
 * When an unanswered request expires: some days after it was made, at the
 * latest at the end of its start day
 * @param {core.Record} reservation
 * @param {core.Record} location
 * @returns {Date}
 */
function getExpiry(reservation, location) {
  const days =
    location.getInt("confirmation_expiry_days") || DEFAULT_EXPIRY_DAYS;
  const expiry = new Date(
    getDate(reservation, "created").getTime() + days * DAY
  );
  const endOfStart = new Date(getStart(reservation).getTime() + DAY);
  return expiry < endOfStart ? expiry : endOfStart;
}

/**
 * When managers are reminded of an unanswered request
 * @param {core.Record} reservation
 * @param {core.Record} location
 * @returns {Date}
 */
function getReminder(reservation, location) {
  const days =
    location.getInt("confirmation_reminder_days") || DEFAULT_REMINDER_DAYS;
  return new Date(getDate(reservation, "created").getTime() + days * DAY);
}

/**
 * Escapes text for HTML emails, e.g. a manager's note
 * @param {string} text
 * @returns {string}
 */
function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\n/g, "<br>");
}

/**
 * Variables of the request emails
 * @param {core.Record} reservation with location, product and user expanded
 */
function getVars(reservation) {
  /** @type {typeof import('./locale')} */
  const { formatDate, getLocale } = require(`${__hooks}/lib/locale`);
  const locale = getLocale();
  const appUrl = require(`${__hooks}/lib/email`).getAppUrl();
  const location = reservation.expandedOne("location");
  const product = reservation.expandedOne("product");
  const user = reservation.expandedOne("user");
  const requestUrl = `${appUrl}/admin/${location.getString("slug")}/requests/${reservation.id}`;
  const end = new Date(reservation.getString("end").split(" ")[0]);
  return {
    APP_URL: appUrl,
    USER_NAME: user ? user.getString("name") : "",
    USER_EMAIL: user ? user.getString("email") : "",
    LOCATION_NAME: location.getString("name"),
    LOCATION_EMAIL: location.getString("email"),
    LOCATION_ADDRESS: escapeHtml(location.getString("address")),
    PRODUCT_URL: `${appUrl}/link/product/${product.id}`,
    PRODUCT_NAME: product.getString("name"),
    RESERVATION_START: formatDate(getStart(reservation), locale),
    RESERVATION_END: formatDate(end, locale),
    MESSAGE: reservation.getString("message"),
    ACCEPT_URL: `${requestUrl}?decision=accept`,
    REJECT_URL: `${requestUrl}?decision=reject`,
    EXPIRY_DATE: formatDate(getExpiry(reservation, location), locale),
    DECISION_NOTE: escapeHtml(reservation.getString("decision_note")),
  };
}

/**
 * Sends an email about a request to its borrower
 * @param {core.Record} reservation
 * @param {TemplateName} templateName
 */
function sendToBorrower(reservation, templateName) {
  /** @type {typeof import('./email')} */
  const { sendLocationTemplateEmail } = require(`${__hooks}/lib/email`);
  $app.expandRecord(reservation, ["location", "product", "user"]);
  const user = reservation.expandedOne("user");
  if (!user) return;
  sendLocationTemplateEmail(
    reservation.expandedOne("location"),
    templateName,
    user.getString("email"),
    require(`${__hooks}/lib/locale`).getLocale(),
    getVars(reservation)
  );
}

/**
 * Sends an email about a request to the location's notification addresses
 * @param {core.Record} reservation
 * @param {TemplateName} templateName
 */
function sendToLocation(reservation, templateName) {
  /** @type {typeof import('./email')} */
  const { sendLocationTemplateEmail } = require(`${__hooks}/lib/email`);
  /** @type {typeof import('./location')} */
  const { getNotificationEmailAddresses } = require(`${__hooks}/lib/location`);
  $app.expandRecord(reservation, ["location", "product", "user"]);
  const location = reservation.expandedOne("location");
  const addresses = getNotificationEmailAddresses(location);
  if (addresses.length === 0) return;
  sendLocationTemplateEmail(
    location,
    templateName,
    addresses,
    require(`${__hooks}/lib/locale`).getLocale(),
    getVars(reservation)
  );
}

/**
 * Hourly: reminds managers of unanswered requests once, and expires requests
 * nobody answered in time
 * @param {Date} [now]
 * @param {string} [locationId] only requests at this location, e.g. in tests
 * @returns {{ reminded: number, expired: number }}
 */
function processPendingRequests(now = new Date(), locationId = "") {
  /** @type {typeof import('./reservation')} */
  const { saveSentEmail } = require(`${__hooks}/lib/reservation`);
  const requests = $app.findRecordsByFilter(
    "reservations",
    locationId
      ? 'confirmation = "pending" && cancelled != true && location = {:location}'
      : 'confirmation = "pending" && cancelled != true',
    "created",
    0,
    0,
    { location: locationId }
  );
  let reminded = 0;
  let expired = 0;
  for (const reservation of requests) {
    if (!reservation) continue;
    try {
      $app.expandRecord(reservation, ["location"]);
      const location = reservation.expandedOne("location");
      if (!location) continue;

      if (now >= getExpiry(reservation, location)) {
        reservation.set("confirmation", "expired");
        reservation.set("cancelled", true);
        reservation.set("decided_at", now.toISOString());
        $app.save(reservation);
        sendToBorrower(reservation, "reservation_expired");
        expired++;
        continue;
      }

      const sent = reservation.getStringSlice("sent_emails");
      if (
        now >= getReminder(reservation, location) &&
        sent.indexOf("request_reminder") === -1
      ) {
        sendToLocation(reservation, "reservation_request_reminder_location");
        saveSentEmail(reservation, "request_reminder");
        reminded++;
      }
    } catch (e) {
      console.error(
        `[reservation-requests] failed for reservation ${reservation.id}:`,
        e
      );
    }
  }
  return { reminded, expired };
}

module.exports = {
  needsConfirmation,
  canDecide,
  getExpiry,
  getStart,
  sendToBorrower,
  sendToLocation,
  processPendingRequests,
};
