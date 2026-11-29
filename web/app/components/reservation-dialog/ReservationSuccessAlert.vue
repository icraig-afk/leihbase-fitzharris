<template>
  <Alert variant="success" data-testid="reservation-success" class="alert">
    {{
      t(reservation.confirmation === "pending" ? "requested" : "reserved", {
        product: product.name,
        start: formatDate(reservation.start, "DD.MM.YYYY", locale),
        end: formatDate(reservation.end, "DD.MM.YYYY", locale),
      })
    }}
  </Alert>
</template>

<script setup lang="ts">
import { formatDate } from "~~/lib/date.js";
import type { Product } from "~~/models/product.js";
import type { Reservation } from "~~/models/reservation.js";
import Alert from "../core/Alert.vue";

// Shows that the reservation of the product has been created
defineProps<{
  product: Product;
  reservation: Reservation;
}>();

const { t, locale } = useI18n({ useScope: "local" });
</script>

<style scoped>
.alert {
  margin: 0;
}
</style>

<i18n lang="json">
{
  "en": {
    "reserved": "{product} has been reserved from {start} to {end}.",
    "requested": "Your request for {product} from {start} to {end} has been sent. You'll get an email when it's accepted or declined."
  },
  "de": {
    "reserved": "{product} ist vom {start} bis {end} erfolgreich reserviert.",
    "requested": "Deine Anfrage für {product} vom {start} bis {end} wurde gesendet. Du bekommst eine E-Mail, sobald sie angenommen oder abgelehnt wird."
  }
}
</i18n>
