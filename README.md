# Leihbase

Leihbase is a web application that covers every aspect of running one or
multiple Borrow Stores (or Libraries of Things): community-driven spaces where
people can borrow items instead of buying them.

## Features

- 🏪 Webshop-style catalog of borrowable products, with category filtering
- 🎫 Online reservations, with user sign-up/login
- 📜 Borrowing terms for all locations or per location, accepted online or in
  the store
- ❓ A FAQ page, managed by admins (Admin > FAQ)
- 👷 Admin section to manage products, reservations and statistics across
  multiple locations
- 📧 Email confirmations and pickup/return reminders, with customizable
  templates
- 🎨 Themeable, available in English and German

## Screenshots

<img src="./screenshots/screenshot-index-page.png" width="49%" /><img src="./screenshots/screenshot-product-page.png" width="49%" /><img src="./screenshots/screenshot-reservation-dialog.png" width="49%" /><img src="./screenshots/screenshot-admin-page.png" width="49%" /><img src="./screenshots/screenshot-admin-reservation-drawer.png" width="49%" /><img src="./screenshots/screenshot-statistics-page.png" width="49%" />

## Tech

- Back-end and API using [PocketBase](https://pocketbase.io/)
- Front-end with server-side rendering using [Nuxt](https://nuxt.com/)

## Deployment

### Docker

Leihbase has two Docker Images available which are both required to set up the
application:

- [leihbase-webapp](https://hub.docker.com/r/lumocra/leihbase-webapp)
- [leihbase-pb](https://hub.docker.com/r/lumocra/leihbase-pb)

Images are tagged with the release version, `latest` is built from the `next`
branch. Pinning a release version is recommended.

Use the following docker-compose.yml as a base to deploy Leihbase using Docker:

```yaml
services:
  leihbase-webapp:
    image: lumocra/leihbase-webapp:v2.3.0
    container_name: leihbase-webapp
    environment:
      NUXT_PUBLIC_LOCALE: "en"
      NUXT_PUBLIC_POCKETBASE_SERVER_BASE_URL: http://leihbase-pb:8090
      NUXT_PUBLIC_POCKETBASE_CLIENT_BASE_URL: <leihbase-pb public url>
      # Plausible settings (https://plausible.io/)
      NUXT_PUBLIC_PLAUSIBLE_TRACKING_DOMAIN: ""
      # Captcha settings (https://trycap.dev)
      NUXT_PUBLIC_CAP_INSTANCE_HOST: ""
      NUXT_PUBLIC_CAP_SITE_KEY: ""

  leihbase-pb:
    image: lumocra/leihbase-pb:v2.3.0
    container_name: leihbase-pb
    environment:
      CONFIG_LOCALE: "en"
      # If a reservation (created in the admin section) is required to have a user
      CONFIG_RESERVATION_REQUIRE_USER: "false"
      # Captcha settings (https://trycap.dev)
      CONFIG_CAP_INSTANCE_HOST: ""
      CONFIG_CAP_SITE_KEY: ""
      CONFIG_CAP_SECRET_KEY: ""
    volumes:
      - ./pb_data:/pb/pb_data
```

#### Environment variables

`leihbase-webapp`:

| Variable                                 | Description                                                                           |
| ---------------------------------------- | ------------------------------------------------------------------------------------- |
| `NUXT_PUBLIC_LOCALE`                     | Language of the front-end: `en` or `de`, optionally with a region for dates (`en-GB`) |
| `NUXT_PUBLIC_POCKETBASE_SERVER_BASE_URL` | URL used by the webapp server to reach PocketBase (e.g. the internal network)         |
| `NUXT_PUBLIC_POCKETBASE_CLIENT_BASE_URL` | Public URL used by the browser to reach PocketBase                                    |
| `NUXT_PUBLIC_PLAUSIBLE_TRACKING_DOMAIN`  | Optional, enables [Plausible](https://plausible.io/) analytics                        |
| `NUXT_PUBLIC_CAP_INSTANCE_HOST`          | Optional, [Cap](https://trycap.dev) captcha instance host                             |
| `NUXT_PUBLIC_CAP_SITE_KEY`               | Optional, Cap captcha site key                                                        |

`leihbase-pb`:

| Variable                          | Description                                                                        |
| --------------------------------- | ---------------------------------------------------------------------------------- |
| `CONFIG_LOCALE`                   | Language of the emails: `en` or `de`, optionally with a region for dates (`en-GB`) |
| `CONFIG_RESERVATION_REQUIRE_USER` | If a reservation created in the admin section is required to be linked to a user   |
| `CONFIG_CAP_INSTANCE_HOST`        | Optional, Cap captcha instance host                                                |
| `CONFIG_CAP_SITE_KEY`             | Optional, Cap captcha site key                                                     |
| `CONFIG_CAP_SECRET_KEY`           | Optional, Cap captcha secret key                                                   |
| `CONFIG_MAIL_ALERT_WEBHOOK_URL`   | Optional, webhook (e.g. Discord) alerted when an email fails to send               |

#### Email

To send emails (reservation confirmations, reminders, notifications), configure
an SMTP server in the PocketBase admin interface (`/_/` > Settings > Mail
settings). Pickup and return reminders are sent by a cron job every day at 12:00
(UTC).

To find out when sending emails stops working (e.g. the SMTP server is
unreachable), set `CONFIG_MAIL_ALERT_WEBHOOK_URL` to a webhook URL, such as a
[Discord channel webhook](https://support.discord.com/hc/en-us/articles/228383668).
A failed email is then posted there, at most once per hour, with the recipient
address partly hidden.

#### Updating & backups

Database migrations are applied automatically when PocketBase starts, so
updating is a matter of changing the image versions and restarting the
containers. Make sure to back up the `pb_data` volume before updating, it
contains all data and uploaded files.

### Fly.io

The repository contains [fly.toml](https://fly.io/docs/reference/configuration/)
files to deploy the service as [fly.io](https://fly.io) applications.

### Initial setup

Leihbase does not have a setup flow yet. After starting the services, enter some
initial data to be able to use the application:

1. Browse to `<leihbase-pb url>/_/` to visit the PocketBase admin interface
1. Create a PocketBase superuser account
1. Create a record in the `leihbase` collection, containing some configuration
   settings for the instance (see [Configuration](#configuration))
1. Create a location in the `location` collection (make sure to set the location
   as 'active')
1. Create a product in the `products` collection (make sure to set the product
   as 'active')
1. Sign up via the front-end, and in the PocketBase admin interface set the
   `role` of your user in the `users` collection to `admin` to get access to the
   Leihbase admin section
1. Now you should be able to visit the front-end

## Configuration

### Users & roles

Users have a `role` which can be set in the PocketBase admin interface in the
`users` collection:

- `user`: can make and manage their own reservations
- `manager`: can manage the products, reservations and opening hours of the
  locations selected in the user's `manager_locations` field
- `admin`: can manage all locations, and the email templates

### Leihbase

The single record in the `leihbase` collection contains instance-wide settings:

- `description`, `image`: shown on the front page
- `imprint`, `privacy_policy`: content of the imprint and privacy policy pages
- `privacy_policy_link`: if set, users have to accept it when signing up
- `privacy_policy`: the current privacy policy, edited in the admin section
  (Instance settings, see [Privacy policy](#privacy-policy)). Replaces
  `privacy_policy_link` when set
- `community_requests` (this fork only): address-verified neighbours can ask the
  community for an item no location lists, from the home page or `/requests`.
  Needs `address_verification` on too. Neighbours who take part are emailed, and
  answer yes or no from the email (no login) or the website; a yes sends the
  helper's name, email address and note to the requester only. Members opt out
  on their profile, or with the link in every request email.
  `community_requests_daily_cap` limits the request emails a day (default 80,
  the rest go out the next day), and `retention_request_days` deletes closed
  requests (placeholder `{RETENTION_REQUESTS}`). Requests close after their "no
  longer needed" date
- `retention_inactive_days`, `retention_warning_days`,
  `retention_reservation_days`, `retention_closed_days` (this fork only): data
  retention periods in days, empty or 0 for off. Every night at 03:00, accounts
  inactive for `retention_inactive_days` are closed, after a warning email
  `retention_warning_days` before. Reservations are anonymised
  `retention_reservation_days` after they ended, and closed accounts deleted
  `retention_closed_days` after closing. Used and expired address codes are
  always deleted. A summary goes to `CONFIG_MAIL_ALERT_WEBHOOK_URL`, if set. The
  privacy policy can show the library's `name` with `{LIBRARY_NAME}`, and the
  periods as set with placeholders: `{RETENTION_INACTIVE}`,
  `{RETENTION_WARNING}`, `{RETENTION_RESERVATIONS}`, `{RETENTION_CLOSED}`,
  `{RETENTION_ADDRESS_CODE}`, and `{RETENTION_LOGS}` and `{RETENTION_BACKUPS}`
  from the PocketBase log and (daily) backup settings. Closed accounts keep a
  SHA-256 fingerprint of their email address, to find them in a dispute:
  `GET /api/retention/closed-accounts?email=…` (superusers)
- `footer_links`: links shown in the footer, in the same JSON format as location
  [links](#links)
- `currency`: currency of deposits on the website and in emails, as an ISO 4217
  code such as `EUR` (the default when empty), `GBP` or `CHF`
- `borrow_agreement`: borrowing terms of all locations without borrowing terms
  of their own, edited in the admin section (Instance settings, see
  [Borrowing terms](#borrowing-terms))
- `style`: CSS variables to theme the front-end, for example:

```css
--background-color: #ffdbc4;
--primary-color: #0d79f2;
--secondary-color: #ffede2;
--text-color: #061134;
--border-radius: 5px;
```

### Email templates

Admins can customize the emails sent by Leihbase per location in the admin
section (Settings > Configure email templates). If no custom template is
enabled, the default template for the configured locale is used.

### Location

#### Notifications

Using the following JSON format the email addresses which should receive
notifications of this location can be configured:

```json
["example@example.com", "sarah@example.com"]
```

#### Links

Links shown on the location page.

```json
[
  {
    "text": "Leihbar Website",
    "link": "https://leihbar-koeln.de"
  }
]
```

#### Borrowing terms

Admins can define borrowing terms per location in the admin section (Settings >
Borrowing terms). Users have to accept them before their first reservation at
the location.

Borrowing terms for all locations are defined in the instance settings (Admin >
Instance settings). They apply to every location without borrowing terms of its
own, and users accept them once for all those locations: when signing up, or
after they changed. They're shown on the `/borrowing-terms` page.

#### Privacy policy

The privacy policy can be written in the instance settings (Admin > Instance
settings), and is shown on the `/privacy` page. Users accept it when signing up,
and the accepted version is stored.

When the privacy policy or the borrowing terms for all locations change, users
are asked to review and accept the new version on their next visit, unless the
change was saved as a minor edit. Without a privacy policy, the
`privacy_policy_link` is used for sign-up, as before.

With 'allow accepting later' enabled, users can reserve without accepting them,
and accept them later or in the store. When the borrowing terms are changed,
users have to accept them again.

The reservations overview shows which users haven't accepted the current
borrowing terms, and managers and admins can record an acceptance in the store
from the reservation.

#### Reservation requests

For locations without a store with reliable opening hours, for example when
items are kept at people's homes, admins can switch on 'Reservations need
confirmation' in the admin section (Settings > Reservation requests).

A reservation is then a request. The location's notification addresses get an
email with links to accept or decline it, which open the request in the admin
section after logging in. Managers can also decide from the reservation in the
admin section. The borrower gets an email with the answer, an optional note, and
the location's email and address, to arrange the pick-up with them. There is no
pick-up reminder at these locations.

A request holds its dates until it's answered. Unanswered requests are reminded
after 2 days and expire after 4 days, or at the latest on their start date,
which frees the dates and tells the borrower. Both can be changed in the
settings. Reservations that managers create themselves don't need confirmation.

#### Opening Hours

Managers and admins can edit the opening hours of a location in the admin
section (Opening hours), including closed dates such as holidays. In the
reservation dialog, pickup and return dates can only be chosen on opening days.
A location without opening hours is treated as open every day.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for how to set up a development
environment, run the tests and contribute changes.

## License

Leihbase is licensed under the
[GNU Affero General Public License v3.0](./LICENSE).
