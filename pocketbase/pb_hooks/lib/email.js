/// <reference path="../../pb_data/types.d.ts" />
/// <reference path="../types.d.ts" />

/** @type {typeof import('./locale')} */
const { formatDate, getLanguage, getLocale } = require(`${__hooks}/lib/locale`);

const ReservationConfirmationVars = /** @type {const} */ ([
  "APP_URL",
  "USER_NAME",
  "LOCATION_NAME",
  "PRODUCT_URL",
  "PRODUCT_NAME",
  "PRODUCT_LINK",
  "PRODUCT_DEPOSIT",
  "RESERVATION_START",
  "RESERVATION_END",
]);

const ReservationConfirmationLocationVars = /** @type {const} */ ([
  "APP_URL",
  "USER_NAME",
  "LOCATION_NAME",
  "USER_EMAIL",
  "PRODUCT_URL",
  "PRODUCT_NAME",
  "RESERVATION_START",
  "RESERVATION_END",
  "MESSAGE",
]);

const ReservationStartReminderVars = /** @type {const} */ ([
  "APP_URL",
  "USER_NAME",
  "LOCATION_NAME",
  "PRODUCT_NAME",
  "RESERVATION_START",
  "START_HOUR",
  "END_HOUR",
]);

const ReservationEndReminderVars = /** @type {const} */ ([
  "APP_URL",
  "USER_NAME",
  "LOCATION_NAME",
  "PRODUCT_NAME",
  "RESERVATION_END",
  "START_HOUR",
  "END_HOUR",
]);

const CancellationConfirmationVars = /** @type {const} */ ([
  "APP_URL",
  "USER_NAME",
  "LOCATION_NAME",
  "PRODUCT_URL",
  "PRODUCT_NAME",
]);

const ReservationCancellationLocationVars = /** @type {const} */ ([
  "APP_URL",
  "USER_NAME",
  "USER_EMAIL",
  "LOCATION_NAME",
  "PRODUCT_URL",
  "PRODUCT_NAME",
  "RESERVATION_START",
  "RESERVATION_END",
]);

// Reservation requests, at locations where a manager accepts or rejects each
// reservation

const ReservationRequestVars = /** @type {const} */ ([
  "APP_URL",
  "USER_NAME",
  "LOCATION_NAME",
  "PRODUCT_URL",
  "PRODUCT_NAME",
  "RESERVATION_START",
  "RESERVATION_END",
  "EXPIRY_DATE",
]);

const ReservationRequestLocationVars = /** @type {const} */ ([
  "APP_URL",
  "USER_NAME",
  "USER_EMAIL",
  "LOCATION_NAME",
  "PRODUCT_URL",
  "PRODUCT_NAME",
  "RESERVATION_START",
  "RESERVATION_END",
  "MESSAGE",
  "ACCEPT_URL",
  "REJECT_URL",
  "EXPIRY_DATE",
]);

const ReservationDecisionVars = /** @type {const} */ ([
  "APP_URL",
  "USER_NAME",
  "LOCATION_NAME",
  "LOCATION_EMAIL",
  "LOCATION_ADDRESS",
  "PRODUCT_URL",
  "PRODUCT_NAME",
  "RESERVATION_START",
  "RESERVATION_END",
  "DECISION_NOTE",
]);

const ReservationExpiredVars = /** @type {const} */ ([
  "APP_URL",
  "USER_NAME",
  "LOCATION_NAME",
  "PRODUCT_URL",
  "PRODUCT_NAME",
  "RESERVATION_START",
  "RESERVATION_END",
]);

const emailTemplateVars = {
  reservation_confirmation: ReservationConfirmationVars,
  reservation_confirmation_location: ReservationConfirmationLocationVars,
  reservation_start_reminder: ReservationStartReminderVars,
  reservation_end_reminder: ReservationEndReminderVars,
  cancellation_confirmation: CancellationConfirmationVars,
  reservation_cancellation_location: ReservationCancellationLocationVars,
  reservation_request: ReservationRequestVars,
  reservation_request_location: ReservationRequestLocationVars,
  reservation_request_reminder_location: ReservationRequestLocationVars,
  reservation_accepted: ReservationDecisionVars,
  reservation_rejected: ReservationDecisionVars,
  reservation_expired: ReservationExpiredVars,
};

/**
 * @typedef {{
 *  reservation_confirmation: (typeof ReservationConfirmationVars)[number];
 *  reservation_confirmation_location: (typeof ReservationConfirmationLocationVars)[number];
 *  reservation_start_reminder: (typeof ReservationStartReminderVars)[number];
 *  reservation_end_reminder: (typeof ReservationEndReminderVars)[number];
 *  cancellation_confirmation: (typeof CancellationConfirmationVars)[number];
 *  reservation_cancellation_location: (typeof ReservationCancellationLocationVars)[number];
 *  reservation_request: (typeof ReservationRequestVars)[number];
 *  reservation_request_location: (typeof ReservationRequestLocationVars)[number];
 *  reservation_request_reminder_location: (typeof ReservationRequestLocationVars)[number];
 *  reservation_accepted: (typeof ReservationDecisionVars)[number];
 *  reservation_rejected: (typeof ReservationDecisionVars)[number];
 *  reservation_expired: (typeof ReservationExpiredVars)[number];
 * }} EmailTemplateVars
 **/

/**
 * The website's address for links in emails, from the Application URL setting,
 * without a trailing slash: "https://example.com/" + "/login" would give
 * "https://example.com//login", which isn't found
 * @returns {string}
 */
function getAppUrl() {
  return String($app.settings().meta.appURL || "").replace(/\/+$/, "");
}

/**
 * Formats currency for use in email templates
 * @param {number} n
 * @param {string} locale
 * @returns {string}
 */
function formatCurrency(n, locale) {
  if (!n) return "";
  /** @type {typeof import('./currency')} */
  const { formatAmount } = require(`${__hooks}/lib/currency`);
  return formatAmount(n, locale);
}

/**
 * Gets default template for a given name and locale
 * @param {TemplateName} templateName
 * @param {string} locale
 * @returns {{subject: string, html: string}|null}
 */
function getDefaultTemplate(templateName, locale) {
  try {
    /** @type {typeof import('./emails.en')} */
    const templates = require(`${__hooks}/lib/emails.${getLanguage(locale)}`);
    if (templates[templateName]) {
      return { ...templates[templateName] };
    }
  } catch (e) {
    console.error(
      `[email] Failed to load default template ${templateName} for locale ${locale}:`,
      e
    );
  }
  return null;
}

/**
 * Renders a template with variables (supports {VAR_NAME} and {#if VAR_NAME}...{/if} syntax)
 * @param {string} template
 * @param {Record<string, string | null>} variables
 * @returns {string}
 */
function renderTemplate(template, variables) {
  if (!template) {
    return template;
  }

  let result = template;

  // First, process {#if VARIABLE}...{/if} conditionals
  // Uses non-greedy matching ([\s\S]*?) to handle content across multiple lines
  result = result.replace(
    /\{#if (\w+)\}([\s\S]*?)\{\/if\}/g,
    (_match, varName, content) => {
      return variables[varName] ? content : "";
    }
  );

  // Then replace {VARIABLE_NAME} placeholders
  result = result.replace(/\{(\w+)\}/g, (match, varName) => {
    return !!variables[varName] ? variables[varName] : match;
  });

  return result;
}

/**
 * Gets sender info for a location. Emails are sent from the sender address of
 * the mail settings, as mail providers (and SPF/DMARC) only accept senders of
 * verified domains, which the location's address (e.g. a Gmail address) may
 * not be. Replies go to the location's address.
 * @param {core.Record} location
 * @returns {{address: string, name: string, replyTo: string}}
 */
function getSenderInfo(location) {
  return {
    address: $app.settings().meta.senderAddress,
    name: location.get("name") || $app.settings().meta.senderName,
    replyTo: location.getString("email"),
  };
}

/**
 * Fetches email templates for a location and template type from the database
 * @param {string} locationId
 * @param {TemplateName} templateName
 * @param {string} locale
 * @returns {{subject: string, html: string}|null}
 */
function getEmailTemplate(locationId, templateName, locale) {
  const templates = $app.findRecordsByFilter(
    "email_templates",
    `location = {:locationId} && name = {:templateName} && locale = {:locale} && enabled = true`,
    "",
    1,
    0,
    {
      locationId,
      templateName,
      locale: getLanguage(locale),
    }
  );

  if (templates && templates.length > 0 && templates[0]) {
    return {
      subject: templates[0].get("subject"),
      html: templates[0].get("html"),
    };
  }

  return null;
}

/**
 * Gets a template (custom or default) and renders it with variables
 * @param {core.Record} location
 * @param {TemplateName} templateName
 * @param {Record<string, string | null>} templateVars - Variables for template rendering
 * @param {string} locale
 * @returns {{subject: string, html: string}}
 */
function getRenderedTemplate(location, templateName, templateVars, locale) {
  // Try to get custom template from database
  const customTemplate = getEmailTemplate(
    location.get("id"),
    templateName,
    locale
  );

  // Try to get default template
  const defaultTemplate = getDefaultTemplate(templateName, locale);

  // Use custom template if available, otherwise use default
  const template = customTemplate || defaultTemplate;

  if (template) {
    return {
      subject: renderTemplate(template.subject, templateVars),
      html: renderTemplate(template.html, templateVars),
    };
  }

  // Fallback to empty template (should not happen with proper defaults)
  return { subject: templateName, html: "" };
}

/**
 * Sends an email to recipient(s) using a template
 * @template {TemplateName} T
 * @param {core.Record} location - The location
 * @param {T} templateName - Name of the template type
 * @param {string|string[]} recipientEmail - Email address(es) of the recipient(s)
 * @param {string} locale - Locale for template lookup
 * @param {Record<EmailTemplateVars[T], string | null>} templateVars - Variables for template rendering
 */
function sendLocationTemplateEmail(
  location,
  templateName,
  recipientEmail,
  locale,
  templateVars
) {
  const senderInfo = getSenderInfo(location);

  const emailTemplate = getRenderedTemplate(
    location,
    templateName,
    templateVars,
    locale
  );

  // Support both single email string and array of emails
  const recipients = Array.isArray(recipientEmail)
    ? recipientEmail.map((email) => ({ address: email }))
    : [{ address: recipientEmail }];

  const email = new MailerMessage({
    from: { address: senderInfo.address, name: senderInfo.name },
    to: recipients,
    headers: senderInfo.replyTo ? { "Reply-To": senderInfo.replyTo } : {},
    ...emailTemplate,
  });
  $app.newMailClient().send(email);
}

/**
 * Generates default preview values for all email template variables
 * @param {string} locale
 * @returns {Record<string, string>}
 */
function generatePreviewVars(locale) {
  return {
    APP_URL: "https://example.com",
    USER_NAME: "John Doe",
    USER_EMAIL: "john@example.com",
    LOCATION_NAME: "Borrow-Store",
    PRODUCT_URL: "https://example.com/product/123",
    PRODUCT_NAME: "Drill Machine",
    PRODUCT_LINK: '<a href="https://example.com/product/123">Drill Machine</a>',
    PRODUCT_DEPOSIT: formatCurrency(50, locale),
    RESERVATION_START: formatDate(new Date("2024-01-15"), locale),
    RESERVATION_END: formatDate(new Date("2024-01-22"), locale),
    START_HOUR: "10:00",
    END_HOUR: "18:00",
    MESSAGE: "This is a test message from the user.",
    LOCATION_EMAIL: "store@example.com",
    LOCATION_ADDRESS: "Example Street 1",
    ACCEPT_URL: "https://example.com/admin/store/requests/123?decision=accept",
    REJECT_URL: "https://example.com/admin/store/requests/123?decision=reject",
    EXPIRY_DATE: formatDate(new Date("2024-01-12"), locale),
    DECISION_NOTE: "Any evening this week works for me.",
  };
}

/**
 * Filters variables to only include those relevant for a specific template
 * @param {TemplateName} templateName
 * @param {Record<string, string>} allVars
 * @returns {Record<string, string>}
 */
function filterTemplateVars(templateName, allVars) {
  const templateVars = emailTemplateVars[templateName];
  if (!templateVars) return {};

  /** @type {Record<string, string>} */
  const filtered = {};
  for (const varName of templateVars) {
    if (allVars[varName] !== undefined) {
      filtered[varName] = allVars[varName];
    }
  }
  return filtered;
}

/**
 * Gets a template (custom or default) without rendering
 * @param {TemplateName} templateName
 * @param {string} locale
 * @param {string|null} locationId
 * @returns {{subject: string, html: string}|null}
 */
function getPreviewTemplate(templateName, locale, locationId = null) {
  let template = null;

  if (locationId) {
    template = getEmailTemplate(locationId, templateName, locale);
  }

  if (!template) {
    template = getDefaultTemplate(templateName, locale);
  }

  if (!template) {
    return null;
  }

  return {
    subject: template.subject,
    html: template.html,
  };
}

/**
 * Renders a template with preview variables
 * @param {string} templateSubject
 * @param {string} templateHtml
 * @param {TemplateName} templateName
 * @returns {{subject: string, html: string}}
 */
function renderPreviewTemplate(templateSubject, templateHtml, templateName) {
  const locale = getLocale();
  const allPreviewVars = generatePreviewVars(locale);
  const templateVars = filterTemplateVars(templateName, allPreviewVars);

  return {
    subject: renderTemplate(templateSubject, templateVars),
    html: renderTemplate(templateHtml, templateVars),
  };
}

module.exports = {
  getAppUrl,
  sendLocationTemplateEmail,
  getSenderInfo,
  formatCurrency,
  getPreviewTemplate,
  renderPreviewTemplate,
  emailTemplateVars,
};
