import { expect, test } from "@playwright/test";

// Links in emails had a double slash ("https://example.com//admin/...") when
// the Application URL ended with a slash
test.describe("paths with repeated leading slashes", () => {
  test("redirect to the path with one slash", async ({ request, baseURL }) => {
    const response = await request.get(`${baseURL}//reservations?tab=1`, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(301);
    expect(response.headers()["location"]).toBe("/reservations?tab=1");
  });

  test("stay on this site", async ({ request, baseURL }) => {
    const response = await request.get(`${baseURL}//evil.example/path`, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(301);
    expect(response.headers()["location"]).toBe("/evil.example/path");
  });
});
