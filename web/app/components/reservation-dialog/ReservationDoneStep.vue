<template>
  <div class="done" data-testid="reservation-success">
    <span class="icon" aria-hidden="true"><Check /></span>
    <Heading is="h3" size="md">
      {{ t(isRequest ? "requested" : "reserved", { product: product.name }) }}
    </Heading>
    <p class="dates">
      {{ formatDate(reservation.start, "dd, D MMM YYYY", locale) }}
      –
      {{ formatDate(reservation.end, "dd, D MMM YYYY", locale) }}
    </p>
    <p v-if="isRequest" class="request" data-testid="reservation-request-info">
      {{ t("request_info") }}
    </p>
    <i18n-t keypath="overview" tag="p" class="overview">
      <NuxtLink
        to="/reservations"
        data-testid="reservation-overview-link"
        @click="emit('close')"
      >
        {{ t("overview_link") }}
      </NuxtLink>
    </i18n-t>
    <Button
      variant="secondary"
      data-testid="reservation-close"
      @click="emit('close')"
    >
      {{ t("close_button") }}
    </Button>
  </div>
</template>

<script setup lang="ts">
import { Check } from "@iconoir/vue";
import { formatDate } from "~~/lib/date.js";
import type { Product } from "~~/models/product.js";
import type { Reservation } from "~~/models/reservation.js";
import Button from "../core/Button.vue";
import Heading from "../core/Heading.vue";

// Last step of the dialog, confirming the reservation
const props = defineProps<{
  product: Product;
  reservation: Reservation;
}>();
const emit = defineEmits<{ close: [] }>();

// At locations where a manager confirms each reservation, it's a request
const isRequest = computed(() => props.reservation.confirmation === "pending");

const { t, locale } = useI18n({ useScope: "local" });
</script>

<style lang="scss" scoped>
// Centered, also vertically in the full screen dialog on mobile
.done {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  padding: 1rem 0 0.5rem;
  text-align: center;
}
.icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 3.5rem;
  height: 3.5rem;
  margin-bottom: 0.25rem;
  border-radius: 50%;
  background-color: var(--surface-success-color);
  svg {
    width: 1.75rem;
    height: 1.75rem;
    stroke-width: 2;
  }
}
.dates,
.request,
.overview {
  margin: 0;
}
.overview {
  margin-bottom: 0.75rem;
}
</style>

<i18n lang="json">
{
  "en": {
    "reserved": "{product} is reserved",
    "requested": "Request for {product} sent",
    "request_info": "The location will accept or decline your request, and you'll get an email with their answer. Then get in touch with them to arrange the pick-up.",
    "overview": "You can also find it in your {0}.",
    "overview_link": "reservations",
    "close_button": "Close"
  },
  "de": {
    "reserved": "{product} ist reserviert",
    "requested": "Anfrage für {product} gesendet",
    "request_info": "Der Standort nimmt deine Anfrage an oder lehnt sie ab, und du bekommst die Antwort per E-Mail. Dann meldet ihr euch, um die Abholung zu vereinbaren.",
    "overview": "Du findest sie auch in deinen {0}.",
    "overview_link": "Reservierungen",
    "close_button": "Schließen"
  }
}
</i18n>
