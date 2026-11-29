<!--
  A reservation request, opened from the request email: a manager of the
  location accepts or declines it. Email links are opened by mail scanners, so
  opening this page changes nothing, only the buttons send the decision.
-->

<template>
  <Container width="lg" centered>
    <PageAlert class="banner" />

    <AdminNav v-if="location" :location="location" />
    <AdminHeader
      v-if="location"
      :title="t('title')"
      :subtitle="location.name"
    />

    <div v-if="reservation" class="lb-stack request">
      <dl class="details">
        <dt>{{ t("borrower") }}</dt>
        <dd data-testid="request-borrower">
          {{ reservation.expand?.user?.name }}
          <template v-if="reservation.expand?.user?.email">
            (<a :href="`mailto:${reservation.expand.user.email}`">{{
              reservation.expand.user.email
            }}</a
            >)
          </template>
        </dd>
        <dt>{{ t("item") }}</dt>
        <dd>{{ reservation.expand?.product?.name }}</dd>
        <dt>{{ t("period") }}</dt>
        <dd>
          {{ formatDate(reservation.start, "dd, D MMM YYYY", locale) }}
          –
          {{ formatDate(reservation.end, "dd, D MMM YYYY", locale) }}
        </dd>
        <template v-if="reservation.message">
          <dt>{{ t("message") }}</dt>
          <dd>{{ reservation.message }}</dd>
        </template>
      </dl>

      <Alert v-if="decided" variant="success" data-testid="request-decided">
        {{ t(decided === "accepted" ? "done.accepted" : "done.rejected") }}
      </Alert>
      <Alert v-else-if="closedText" variant="info" data-testid="request-closed">
        {{ closedText }}
      </Alert>
      <form v-else class="lb-stack" @submit.prevent>
        <p>{{ t("question") }}</p>
        <Textarea
          id="decision-note"
          v-model="note"
          :label="t('note.label')"
          :description="t('note.description')"
          :rows="3"
          data-testid="decision-note"
          class="max-w"
        />
        <Alert v-if="error" variant="error">{{ error }}</Alert>
        <div class="buttons">
          <Button
            :variant="preselected === 'reject' ? 'secondary' : 'primary'"
            :loading="loading === 'accepted'"
            :disabled="!!loading"
            data-testid="request-accept"
            @click="decide('accepted')"
          >
            {{ t("accept") }}
          </Button>
          <Button
            :variant="preselected === 'reject' ? 'primary' : 'secondary'"
            :loading="loading === 'rejected'"
            :disabled="!!loading"
            data-testid="request-reject"
            @click="decide('rejected')"
          >
            {{ t("reject") }}
          </Button>
        </div>
      </form>
    </div>
  </Container>
</template>

<script lang="ts" setup>
import { formatDate } from "@@/lib/date";
import type { Location } from "@@/models/location";
import type { Reservation } from "@@/models/reservation";
import AdminHeader from "@/components/admin/AdminHeader.vue";
import Alert from "@/components/core/Alert.vue";
import Button from "@/components/core/Button.vue";
import Container from "@/components/core/Container.vue";
import Textarea from "@/components/core/Textarea.vue";
import PageAlert from "@/components/page-alert/PageAlert.vue";
import { ClientResponseError } from "pocketbase";
import AdminNav from "../components/AdminNav.vue";

const { t, locale } = useI18n({ useScope: "local" });
const route = useRoute();
const { pb, isValid } = usePocketbase();

if (!isValid.value) {
  // Managers rarely log in: log in, then come back to this request
  await navigateTo({ path: "/login", query: { return: route.fullPath } });
}

const slug = route.params.location as string;
const id = route.params.id as string;

// Only managers of the location can see it
const location = await useLocation<Location>({ slug });
if (!location.value || !location.value.id) {
  throw createError({ statusCode: 404, statusMessage: "Page Not Found" });
}

const { data: reservation } = await useAsyncData(
  `admin_request_${id}`,
  () =>
    pb.collection("reservations").getOne<Reservation>(id, {
      expand: "product,user",
    }),
  { default: () => null }
);
if (!reservation.value || reservation.value.location !== location.value.id) {
  throw createError({ statusCode: 404, statusMessage: "Page Not Found" });
}

useHead({ title: `${t("title")} | ${location.value.name}` });

// The button the email link was for is shown first
const preselected = route.query.decision === "reject" ? "reject" : "accept";
const note = ref("");
const loading = ref<"" | "accepted" | "rejected">("");
const error = ref("");
const decided = ref<"" | "accepted" | "rejected">("");

// Why the request can't be decided (anymore)
const closedText = computed(() => {
  const r = reservation.value;
  if (!r) return "";
  if (r.confirmation === "accepted") return t("closed.accepted");
  if (r.confirmation === "rejected") return t("closed.rejected");
  if (r.confirmation === "expired") return t("closed.expired");
  if (r.cancelled) return t("closed.cancelled");
  if (r.confirmation !== "pending") return t("closed.not_a_request");
  return "";
});

async function decide(decision: "accepted" | "rejected") {
  loading.value = decision;
  error.value = "";
  try {
    reservation.value = await pb
      .collection("reservations")
      .update<Reservation>(
        id,
        { confirmation: decision, decision_note: note.value },
        { expand: "product,user" }
      );
    decided.value = decision;
  } catch (e) {
    const message =
      e instanceof ClientResponseError ? e.response?.message : undefined;
    error.value =
      message === "Request_start_passed."
        ? t("errors.start_passed")
        : message === "Request_already_decided." ||
            message === "Request_cancelled."
          ? t("errors.already_decided")
          : t("errors.general");
  } finally {
    loading.value = "";
  }
}
</script>

<style scoped>
.request {
  max-width: 36rem;
}
.details {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: var(--spacing-2) var(--spacing-4);
  margin: 0;
}
.details dt {
  font-weight: var(--font-weight-bold);
}
.details dd {
  margin: 0;
  overflow-wrap: anywhere;
}
.buttons {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-3);
}
.max-w {
  max-width: 36rem;
}
</style>

<i18n lang="json">
{
  "en": {
    "title": "Reservation request",
    "borrower": "Borrower",
    "item": "Item",
    "period": "Period",
    "message": "Message",
    "question": "Can you lend this item for these dates?",
    "note": {
      "label": "Note to the borrower (optional)",
      "description": "Sent with your answer, e.g. when they can pick it up."
    },
    "accept": "Accept",
    "reject": "Decline",
    "done": {
      "accepted": "Accepted. The borrower got an email with your contact details, to arrange the pick-up.",
      "rejected": "Declined. The borrower got an email, and the item is free again for these dates."
    },
    "closed": {
      "accepted": "This request has already been accepted.",
      "rejected": "This request has already been declined.",
      "expired": "This request expired, as it wasn't answered in time.",
      "cancelled": "The borrower cancelled this request.",
      "not_a_request": "This reservation doesn't need confirmation."
    },
    "errors": {
      "start_passed": "The start date of this request has passed, so it can't be accepted anymore.",
      "already_decided": "This request has already been answered or cancelled. Reload the page to see its status.",
      "general": "The answer couldn't be saved, please try again."
    }
  },
  "de": {
    "title": "Reservierungsanfrage",
    "borrower": "Ausleihende Person",
    "item": "Gegenstand",
    "period": "Zeitraum",
    "message": "Nachricht",
    "question": "Kannst du diesen Gegenstand für diese Tage verleihen?",
    "note": {
      "label": "Nachricht an die ausleihende Person (optional)",
      "description": "Wird mit deiner Antwort gesendet, z. B. wann sie ihn abholen kann."
    },
    "accept": "Annehmen",
    "reject": "Ablehnen",
    "done": {
      "accepted": "Angenommen. Die ausleihende Person hat eine E-Mail mit deinen Kontaktdaten bekommen, um die Abholung zu vereinbaren.",
      "rejected": "Abgelehnt. Die ausleihende Person hat eine E-Mail bekommen, und der Gegenstand ist für diese Tage wieder frei."
    },
    "closed": {
      "accepted": "Diese Anfrage wurde bereits angenommen.",
      "rejected": "Diese Anfrage wurde bereits abgelehnt.",
      "expired": "Diese Anfrage ist verfallen, da sie nicht rechtzeitig beantwortet wurde.",
      "cancelled": "Die ausleihende Person hat diese Anfrage storniert.",
      "not_a_request": "Diese Reservierung muss nicht bestätigt werden."
    },
    "errors": {
      "start_passed": "Der Starttag dieser Anfrage ist vorbei, sie kann nicht mehr angenommen werden.",
      "already_decided": "Diese Anfrage wurde bereits beantwortet oder storniert. Lade die Seite neu, um ihren Status zu sehen.",
      "general": "Die Antwort konnte nicht gespeichert werden, bitte versuche es erneut."
    }
  }
}
</i18n>
