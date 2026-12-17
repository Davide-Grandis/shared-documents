const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

const themeSnippet = (theme) => `<style id="__theme">html.__dark{background:#fff;filter:invert(.88) hue-rotate(180deg)}html.__dark :is(img,video,picture,canvas,iframe){filter:invert(1) hue-rotate(180deg)}</style><script>(function(){var d=document.documentElement;function s(t){d.classList.toggle("__dark",t==="dark")}s(${JSON.stringify(theme)});addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(a&&/^https?:$/.test(a.protocol)&&a.href.split("#")[0]!==location.href.split("#")[0]){a.target="_blank";a.rel="noopener noreferrer"}},true);addEventListener("message",function(e){if(e.source!==parent)return;var m=e.data;if(m==="dark"||m==="light")s(m);else if(m&&typeof m.zoom==="number")d.style.zoom=m.zoom;else if(m&&m.top)scrollTo({top:0,behavior:"smooth"})})})()</script>`;

const isHtml = (k) => /\.html?$/i.test(k);
const titleOf = (k) => k.replace(/\.html?$/i, "").replace(/[-_]+/g, " ").trim();

async function listDocs(env) {
  const docs = [];
  let cursor;
  do {
    const r = await env.DOCS.list({ cursor });
    for (const o of r.objects) if (isHtml(o.key)) docs.push({ id: o.key, title: titleOf(o.key) });
    cursor = r.truncated ? r.cursor : undefined;
  } while (cursor);
  return docs.sort((a, b) => a.title.localeCompare(b.title));
}

export default {
  async fetch(request, env) {
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
    const { pathname: path, searchParams } = new URL(request.url);

    if (path === "/api/docs") return json(await listDocs(env));

    if (path.startsWith("/content/")) {
      const key = decodeURIComponent(path.slice("/content/".length));
      const obj = isHtml(key) ? await env.DOCS.get(key) : null;
      if (!obj) return new Response("Not found", { status: 404 });
      const snippet = themeSnippet(searchParams.get("theme") === "light" ? "light" : "dark");
      let injected = false;
      const inject = { element(e) { if (!injected) { injected = true; e.prepend(snippet, { html: true }); } } };
      const body = new HTMLRewriter().on("head", inject).on("body", inject).transform(new Response(obj.body)).body;
      return new Response(body, {
        headers: {
          "content-type": "text/html; charset=utf-8",
          // Sandbox: document HTML cannot run scripts against this origin.
          "content-security-policy": "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox",
          "x-content-type-options": "nosniff",
          "cache-control": "no-cache",
        },
      });
    }

    if (path.startsWith("/api/")) return json({ error: "Not found" }, 404);
    return env.ASSETS.fetch(request);
  },
};
