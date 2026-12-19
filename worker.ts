import { DurableObject } from "cloudflare:workers";
import { initial, change, sample, machines } from "./model";
type Env = { SESSIONS: DurableObjectNamespace<Workspace> };
export default {
  async fetch(req: Request, env: Env) {
    const url = new URL(req.url);
    if (
      req.method !== "GET" &&
      (req.method !== "POST" ||
        req.headers.get("origin") !== url.origin ||
        req.headers.get("content-type") !== "application/json")
    )
      return new Response(null, { status: 403 });
    const cookie = req.headers
      .get("cookie")
      ?.match(/(?:^|; )demo=([a-f0-9-]{36})(?:;|$)/)?.[1];
    const id = cookie || crypto.randomUUID();
    const response = await env.SESSIONS.get(env.SESSIONS.idFromName(id)).fetch(
      req,
    );
    if (response.status === 101) return response;
    const result = new Response(response.body, response);
    result.headers.set("Cache-Control", "no-store");
    if (!cookie)
      result.headers.set(
        "Set-Cookie",
        "demo=" +
          id +
          "; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400" +
          (url.protocol === "https:" ? "; Secure" : ""),
      );
    return result;
  },
};
export class Workspace extends DurableObject {
  async alarm() {
    await this.ctx.storage.deleteAll();
  }
  async fetch(req: Request) {
    const path = new URL(req.url).pathname;
    if (path === "/api/live" && req.headers.get("Upgrade") === "websocket") {
      if (req.headers.get("Origin") !== new URL(req.url).origin)
        return new Response(null, { status: 403 });
      const [client, server] = Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(server);
      return new Response(null, { status: 101, webSocket: client });
    }
    if (path !== "/api/state") return new Response(null, { status: 404 });
    const action =
      req.method === "POST" ? await req.json().catch(() => null) : undefined;
    const db = this.ctx.storage;
    if ((await db.getAlarm()) === null)
      await db.setAlarm(Date.now() + 86400000);
    const data = await db.transaction(async (tx) => {
      const current =
        (await tx.get<ReturnType<typeof initial>>("state")) ?? initial();
      if (action === undefined) return current;
      const next = change(current, action);
      if (next) await tx.put("state", next);
      return next;
    });
    return Response.json(data, { status: data ? 200 : 400 });
  }
  async webSocketMessage(socket: WebSocket, message: string | ArrayBuffer) {
    if (message !== "tick") return;
    const faults = (
      (await this.ctx.storage.get<ReturnType<typeof initial>>("state")) ??
      initial()
    ).faults;
    const time = Date.now();
    socket.send(
      JSON.stringify({
        time,
        values: machines.map((_, i) => sample(i, time, faults.includes(i))),
      }),
    );
  }
}
