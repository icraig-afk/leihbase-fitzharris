/// <reference path="../pb_data/types.d.ts" />

// Reservation requests: locations can require a manager to accept or reject
// each reservation, e.g. when items are kept at people's homes instead of a
// store with reliable opening hours.
//
// Rejected and expired requests are also cancelled, so every availability check
// (which skips cancelled reservations) frees their dates.

const LOCATION = "nkbfankqkyubdu9";
const RESERVATIONS = "h7plyphsy0mgjpf";
const PUBLIC_LOCATIONS = "forvpmnark8rtoz";
const EMAIL_TEMPLATES = "pbc_242159415";

const TEMPLATE_NAMES = [
  "reservation_request",
  "reservation_request_location",
  "reservation_request_reminder_location",
  "reservation_accepted",
  "reservation_rejected",
  "reservation_expired",
];

// Emails sent for a reservation, so each is sent once
const SENT_EMAILS = ["request", "request_reminder"];

// The column is added to the existing public_locations query, which may
// differ between instances (e.g. a customised borrow_agreement column)
const AFTER = "borrow_agreement_optional,";
const COLUMN = " reservation_confirmation,";

migrate(
  (app) => {
    const location = app.findCollectionByNameOrId(LOCATION);
    location.fields.add(
      new Field({
        id: "bool1795500001",
        name: "reservation_confirmation",
        type: "bool",
        help: "Reservations are requests, which a manager of the location accepts or rejects.",
      })
    );
    location.fields.add(
      new Field({
        id: "number1795500002",
        name: "confirmation_reminder_days",
        type: "number",
        onlyInt: true,
        min: 0,
        help: "Days after which managers are reminded of an unanswered request (default 2).",
      })
    );
    location.fields.add(
      new Field({
        id: "number1795500003",
        name: "confirmation_expiry_days",
        type: "number",
        onlyInt: true,
        min: 0,
        help: "Days after which an unanswered request expires (default 4).",
      })
    );
    app.save(location);

    const reservations = app.findCollectionByNameOrId(RESERVATIONS);
    reservations.fields.add(
      new Field({
        id: "select1795500004",
        name: "confirmation",
        type: "select",
        maxSelect: 1,
        values: ["pending", "accepted", "rejected", "expired"],
        help: "Empty when the location doesn't require confirmation.",
      })
    );
    reservations.fields.add(
      new Field({
        id: "date1795500005",
        name: "decided_at",
        type: "date",
      })
    );
    reservations.fields.add(
      new Field({
        id: "relation1795500006",
        name: "decided_by",
        type: "relation",
        collectionId: "_pb_users_auth_",
        cascadeDelete: false,
        maxSelect: 1,
      })
    );
    reservations.fields.add(
      new Field({
        id: "text1795500007",
        name: "decision_note",
        type: "text",
        max: 500,
      })
    );
    const sentEmails = reservations.fields.getByName("sent_emails");
    sentEmails.values = [...sentEmails.values, ...SENT_EMAILS];
    app.save(reservations);

    const publicLocations = app.findCollectionByNameOrId(PUBLIC_LOCATIONS);
    if (publicLocations.viewQuery.indexOf(AFTER) === -1) {
      throw new Error(`public_locations: "${AFTER}" not found in the query`);
    }
    publicLocations.viewQuery = publicLocations.viewQuery.replace(
      AFTER,
      AFTER + COLUMN
    );
    app.save(publicLocations);

    const emailTemplates = app.findCollectionByNameOrId(EMAIL_TEMPLATES);
    const name = emailTemplates.fields.getByName("name");
    name.values = [...name.values, ...TEMPLATE_NAMES];
    app.save(emailTemplates);
  },
  (app) => {
    const emailTemplates = app.findCollectionByNameOrId(EMAIL_TEMPLATES);
    const name = emailTemplates.fields.getByName("name");
    name.values = name.values.filter((v) => !TEMPLATE_NAMES.includes(v));
    app.save(emailTemplates);

    const publicLocations = app.findCollectionByNameOrId(PUBLIC_LOCATIONS);
    publicLocations.viewQuery = publicLocations.viewQuery.replace(COLUMN, "");
    app.save(publicLocations);

    const reservations = app.findCollectionByNameOrId(RESERVATIONS);
    for (const id of [
      "select1795500004",
      "date1795500005",
      "relation1795500006",
      "text1795500007",
    ]) {
      reservations.fields.removeById(id);
    }
    const sentEmails = reservations.fields.getByName("sent_emails");
    sentEmails.values = sentEmails.values.filter(
      (v) => !SENT_EMAILS.includes(v)
    );
    app.save(reservations);

    const location = app.findCollectionByNameOrId(LOCATION);
    for (const id of [
      "bool1795500001",
      "number1795500002",
      "number1795500003",
    ]) {
      location.fields.removeById(id);
    }
    app.save(location);
  }
);
