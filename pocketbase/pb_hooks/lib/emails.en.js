module.exports = {
  reservation_confirmation: {
    subject: "Reservation confirmation of '{PRODUCT_NAME}'",
    html: `Hi {USER_NAME},<br>
<br>
your reservation for the item "{PRODUCT_LINK}" is confirmed. You can pick it up on {RESERVATION_START} and use it until {RESERVATION_END}.<br>
<br>
{#if PRODUCT_DEPOSIT}Please bring the deposit of {PRODUCT_DEPOSIT}, preferably in exact change.<br><br>{/if}
You can cancel anytime in your <a href="{APP_URL}/reservations">reservation overview</a>.<br>
<br>
Best regards,<br>
The {LOCATION_NAME} team`,
  },
  reservation_confirmation_location: {
    subject: "New reservation: {USER_NAME} - {PRODUCT_NAME}",
    html: `Hi,<br>
<br>
A new reservation by {USER_NAME} (<a href="mailto:{USER_EMAIL}">{USER_EMAIL}</a>).<br>
<br>
<strong>Details</strong><br>
Location: {LOCATION_NAME}<br>
Item: <a href="{PRODUCT_URL}">{PRODUCT_NAME}</a><br>
Start: {RESERVATION_START}<br>
End: {RESERVATION_END}<br>
{#if MESSAGE}
<br>
{USER_NAME} writes:<br>
<blockquote>
{MESSAGE}<br>
</blockquote>
{/if}`,
  },
  reservation_start_reminder: {
    subject: "Pick-up of '{PRODUCT_NAME}'",
    html: `Hi {USER_NAME},<br>
<br>
you reserved a {PRODUCT_NAME} at {LOCATION_NAME}. The item can be picked up tomorrow ({RESERVATION_START}) {#if START_HOUR}between {START_HOUR} and {END_HOUR}{/if}.<br>
If you no longer need it, you can cancel your reservation in your <a href="{APP_URL}/reservations">reservation overview</a>.<br>
<br>
Best regards,<br>
The {LOCATION_NAME} team`,
  },
  reservation_end_reminder: {
    subject: "Return of '{PRODUCT_NAME}'",
    html: `Hi {USER_NAME},<br>
<br>
we hope everything worked out well with the item '{PRODUCT_NAME}'!
<br>
The borrow-period ends tomorrow ({RESERVATION_END}), so we would like to remind you of returning it to {LOCATION_NAME}.<br>
<br>
{#if START_HOUR}{LOCATION_NAME} is tomorrow open from {START_HOUR} to {END_HOUR}.<br><br>{/if}
If you would like to keep the item for longer, you can extend the reservation in your <a href="{APP_URL}/reservations">reservation overview</a>.<br>
<br>
Best regards,<br>
The {LOCATION_NAME} team`,
  },
  cancellation_confirmation: {
    subject: "Cancellation confirmation for {PRODUCT_NAME}",
    html: `Hi {USER_NAME},<br>
<br>
We hereby confirm the cancellation of your reservation for the item "<a href="{PRODUCT_URL}">{PRODUCT_NAME}</a>".<br>
<br>
Thanks for sharing, the item is now available again for other neighbours!<br>
<br>
See you next time!<br>
<br>
Best regards,<br>
The {LOCATION_NAME} team`,
  },
  reservation_cancellation_location: {
    subject: "Cancellation: {USER_NAME} - {PRODUCT_NAME}",
    html: `The reservation of {USER_NAME} (<a href="mailto:{USER_EMAIL}">{USER_EMAIL}</a>) for the item "{PRODUCT_NAME}" has been cancelled.<br>
<br>
<strong>Details</strong><br>
Location: {LOCATION_NAME}<br>
Item: <a href="{PRODUCT_URL}">{PRODUCT_NAME}</a><br>
Start: {RESERVATION_START}<br>
End: {RESERVATION_END}`,
  },
  reservation_request: {
    subject: "Reservation request for '{PRODUCT_NAME}'",
    html: `Hi {USER_NAME},<br>
<br>
thanks for your request to borrow "<a href="{PRODUCT_URL}">{PRODUCT_NAME}</a>" from {RESERVATION_START} to {RESERVATION_END}.<br>
<br>
{LOCATION_NAME} will accept or decline it, and we'll email you their answer. If there's no answer by {EXPIRY_DATE}, the request expires and the item is free again.<br>
<br>
You can cancel the request anytime in your <a href="{APP_URL}/reservations">reservation overview</a>.<br>
<br>
Best regards,<br>
The {LOCATION_NAME} team`,
  },
  reservation_request_location: {
    subject: "Reservation request: {USER_NAME} - {PRODUCT_NAME}",
    html: `Hi,<br>
<br>
{USER_NAME} (<a href="mailto:{USER_EMAIL}">{USER_EMAIL}</a>) would like to borrow an item. Please accept or decline the request.<br>
<br>
<strong>Details</strong><br>
Location: {LOCATION_NAME}<br>
Item: <a href="{PRODUCT_URL}">{PRODUCT_NAME}</a><br>
Start: {RESERVATION_START}<br>
End: {RESERVATION_END}<br>
{#if MESSAGE}
<br>
{USER_NAME} writes:<br>
<blockquote>
{MESSAGE}<br>
</blockquote>
{/if}
<br>
<a href="{ACCEPT_URL}">Accept</a> &nbsp;|&nbsp; <a href="{REJECT_URL}">Decline</a><br>
<br>
Without an answer, the request expires on {EXPIRY_DATE}.`,
  },
  reservation_request_reminder_location: {
    subject: "Reminder: reservation request from {USER_NAME} - {PRODUCT_NAME}",
    html: `Hi,<br>
<br>
{USER_NAME} (<a href="mailto:{USER_EMAIL}">{USER_EMAIL}</a>) is still waiting for an answer to their request to borrow "<a href="{PRODUCT_URL}">{PRODUCT_NAME}</a>" from {RESERVATION_START} to {RESERVATION_END}.<br>
<br>
<a href="{ACCEPT_URL}">Accept</a> &nbsp;|&nbsp; <a href="{REJECT_URL}">Decline</a><br>
<br>
Without an answer, the request expires on {EXPIRY_DATE}.`,
  },
  reservation_accepted: {
    subject: "Reservation accepted: '{PRODUCT_NAME}'",
    html: `Hi {USER_NAME},<br>
<br>
good news: {LOCATION_NAME} accepted your request to borrow "<a href="{PRODUCT_URL}">{PRODUCT_NAME}</a>" from {RESERVATION_START} to {RESERVATION_END}.<br>
{#if DECISION_NOTE}
<br>
They write:<br>
<blockquote>
{DECISION_NOTE}<br>
</blockquote>
{/if}
<br>
Please get in touch with them to arrange the pick-up. You can reply to this email.<br>
<br>
<strong>{LOCATION_NAME}</strong><br>
{#if LOCATION_EMAIL}Email: <a href="mailto:{LOCATION_EMAIL}">{LOCATION_EMAIL}</a><br>{/if}
{#if LOCATION_ADDRESS}Address: {LOCATION_ADDRESS}<br>{/if}
<br>
You can cancel anytime in your <a href="{APP_URL}/reservations">reservation overview</a>.<br>
<br>
Best regards,<br>
The {LOCATION_NAME} team`,
  },
  reservation_rejected: {
    subject: "Reservation declined: '{PRODUCT_NAME}'",
    html: `Hi {USER_NAME},<br>
<br>
unfortunately {LOCATION_NAME} can't lend you "<a href="{PRODUCT_URL}">{PRODUCT_NAME}</a>" from {RESERVATION_START} to {RESERVATION_END}.<br>
{#if DECISION_NOTE}
<br>
They write:<br>
<blockquote>
{DECISION_NOTE}<br>
</blockquote>
{/if}
<br>
Maybe another location has one, or you can try other dates: <a href="{APP_URL}">browse the items</a>.<br>
<br>
Best regards,<br>
The {LOCATION_NAME} team`,
  },
  reservation_expired: {
    subject: "No answer to your request for '{PRODUCT_NAME}'",
    html: `Hi {USER_NAME},<br>
<br>
{LOCATION_NAME} didn't answer your request to borrow "<a href="{PRODUCT_URL}">{PRODUCT_NAME}</a>" from {RESERVATION_START} to {RESERVATION_END} in time, so the request has expired.<br>
<br>
Maybe another location has one, or you can try again: <a href="{APP_URL}">browse the items</a>.<br>
<br>
Best regards,<br>
The {LOCATION_NAME} team`,
  },
};
