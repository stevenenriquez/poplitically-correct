export async function onRequest(context) {
  const res = await context.next();
  if (res.status !== 404) return res;
  const url = new URL(context.request.url);
  url.pathname = "/admin/index.html";
  return context.env.ASSETS.fetch(new Request(url, context.request));
}
