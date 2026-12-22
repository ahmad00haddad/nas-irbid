// nas-irbid.com → nas-irbid.lovable.app (Cloudflare Worker, deployed from the dashboard)
const ORIGIN = "https://nas-irbid.lovable.app";
const HOST = "nas-irbid.com";

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.hostname === "www." + HOST || (url.hostname === HOST && url.protocol === "http:")) {
      url.protocol = "https:";
      url.hostname = HOST;
      return Response.redirect(url.toString(), 301);
    }
    const upstream = new Request(ORIGIN + url.pathname + url.search, request);
    const res = await fetch(upstream, { redirect: "manual" });
    const out = new Response(res.body, res);
    const location = out.headers.get("location");
    if (location) out.headers.set("location", location.replace(ORIGIN, "https://" + HOST));
    return out;
  },
};
