/**
 * Redirects paths with repeated leading slashes ("//admin/...") to the path
 * with one, as links in emails had them when the Application URL ended with
 * a slash. Only the path changes, so the redirect stays on this site.
 */
export default defineEventHandler((event) => {
  const url = event.node.req.url || "";
  if (/^\/[/\\]/.test(url)) {
    return sendRedirect(event, `/${url.replace(/^[/\\]+/, "")}`, 301);
  }
});
