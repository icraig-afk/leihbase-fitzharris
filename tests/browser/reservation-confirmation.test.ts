import { expect, test } from "@playwright/test";
import type { Reservation } from "../../web/models/reservation";
import { createLocation } from "../lib/location";
import { waitForMail } from "../lib/mail";
import { createProduct } from "../lib/product";
import { closeReservationDialog, reserve } from "../lib/reservation";
import { createUser, DEFAULT_PASSWORD } from "../lib/user";
import { uniqueId, waitForHydration } from "../lib/utils";
import { pocketbase } from "../services/pocketbase";

test.describe("reservation requests", () => {
  test("a borrower requests, the manager accepts from the email link", async ({
    page,
    browser,
  }) => {
    const pb = await pocketbase();
    const location = await createLocation("multiple");
    const managerEmail = `manager-${uniqueId()}@example.com`;
    await pb.collection("location").update(location.id, {
      reservation_confirmation: true,
      notifications: [managerEmail],
    });
    await createUser(managerEmail, DEFAULT_PASSWORD, "manager", [location.id]);
    const product = await createProduct(location);

    // The borrower requests the item
    const email = `borrower-${uniqueId()}@example.com`;
    const borrower = await createUser(email, DEFAULT_PASSWORD);
    await page.goto("/login");
    await waitForHydration(page);
    await page.getByTestId("email-input").fill(email);
    await page.getByTestId("password-input").fill(DEFAULT_PASSWORD);
    await page.getByTestId("submit-button").click();
    await page.waitForURL(/\/profile/);
    // Directly, as the new location's product may not be on the first page
    await page.goto(`/l/${location.slug}/p/${product.id}`);
    await reserve(page, 0, 1);
    await expect(page.getByTestId("reservation-success")).toContainText(
      `Request for ${product.name} sent`
    );
    await expect(page.getByTestId("reservation-request-info")).toBeVisible();
    await closeReservationDialog(page);

    // The manager opens the Accept link from the email, logs in, and accepts
    const mail = await waitForMail(managerEmail, "Reservation request:");
    const link = mail.HTML.match(/href="([^"]*decision=accept)"/)?.[1];
    expect(link).toBeTruthy();
    const managerContext = await browser.newContext();
    const managerPage = await managerContext.newPage();
    await managerPage.goto(new URL(link!).pathname + new URL(link!).search);
    await managerPage.waitForURL(/\/login/);
    await waitForHydration(managerPage);
    await managerPage.getByTestId("email-input").fill(managerEmail);
    await managerPage.getByTestId("password-input").fill(DEFAULT_PASSWORD);
    await managerPage.getByTestId("submit-button").click();
    await managerPage.waitForURL(/\/requests\//);
    await waitForHydration(managerPage);
    // Email addresses are hidden from managers, the request email has it
    await expect(managerPage.getByTestId("request-borrower")).toContainText(
      borrower.name
    );
    await managerPage
      .getByTestId("decision-note")
      .fill("Ring the bell any evening.");
    await managerPage.getByTestId("request-accept").click();
    await expect(managerPage.getByTestId("request-decided")).toBeVisible();
    await managerContext.close();

    // The borrower gets the answer
    const reservation = (
      await pb.collection("reservations").getFullList<Reservation>({
        filter: pb.filter("user = {:user}", { user: borrower.id }),
      })
    )[0]!;
    expect(reservation.confirmation).toBe("accepted");
    const accepted = await waitForMail(email, "Reservation accepted");
    expect(accepted.HTML).toContain("Ring the bell any evening.");
  });
});
