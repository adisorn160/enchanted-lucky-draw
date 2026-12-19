type RoomRecord = { id: string; secret: string; data: unknown; revision: number };
type RoomNamespace = { getByName(name: string): { fetch(request: Request): Promise<Response> } };
type Env = { ROOMS: RoomNamespace; ROOM_SERVICE_KEY: string };
const roomPath = /^\/rooms\/([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/;
const ROOM_LIFETIME = 8 * 60 * 60 * 1000;

type StoredRoom = { record: RoomRecord; expiresAt: number };
type RoomStorage = {
  get<T>(key: string): Promise<T | undefined>;
  put<T>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<boolean>;
  setAlarm(time: number): Promise<void>;
};
type RoomContext = {
  storage: RoomStorage;
  blockConcurrencyWhile<T>(callback: () => Promise<T>): Promise<T>;
};

export class TemporaryRoom {
  private readonly ctx: RoomContext;

  constructor(ctx: RoomContext) {
    this.ctx = ctx;
  }

  async fetch(request: Request) {
    const method = request.method;
    if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(method)) {
      return new Response(null, { status: 405 });
    }

    const body = method === 'GET' ? null : await request.json();
    const { storage } = this.ctx;
    return this.ctx.blockConcurrencyWhile(async () => {
      const stored = await storage.get<StoredRoom>('room');
      const room = stored && Date.now() < stored.expiresAt ? stored : undefined;
      if (stored && !room) await storage.delete('room');

      if (method === 'GET') return Response.json(room?.record ?? null);
      if (method === 'POST') {
        if (room) return new Response(null, { status: 409 });
        const expiresAt = Date.now() + ROOM_LIFETIME;
        await storage.setAlarm(expiresAt);
        await storage.put<StoredRoom>('room', { record: body as RoomRecord, expiresAt });
        return new Response(null, { status: 201 });
      }

      const move = body as { revision: number; data?: unknown };
      if (!room || move.revision !== room.record.revision) {
        return new Response(null, { status: 409 });
      }
      if (method === 'DELETE') {
        await storage.delete('room');
      } else {
        await storage.put<StoredRoom>('room', {
          ...room,
          record: { ...room.record, revision: move.revision + 1, data: move.data },
        });
      }
      return new Response(null, { status: 204 });
    });
  }

  async alarm() {
    const { storage } = this.ctx;
    await this.ctx.blockConcurrencyWhile(async () => {
      const room = await storage.get<StoredRoom>('room');
      if (!room) return;
      if (Date.now() >= room.expiresAt) {
        await storage.delete('room');
      } else {
        await storage.setAlarm(room.expiresAt);
      }
    });
  }
}

export default {
  async fetch(request: Request, env: Env) {
    const room = roomPath.exec(new URL(request.url).pathname);
    if (!room) return new Response(null, {status:404});
    if (!env.ROOM_SERVICE_KEY || request.headers.get('authorization') !== 'Bearer ' + env.ROOM_SERVICE_KEY) {
      return new Response(null, {status:403});
    }
    return env.ROOMS.getByName(room[1]).fetch(request);
  },
};
