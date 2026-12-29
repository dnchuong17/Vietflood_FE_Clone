/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS harness loads the backend's CommonJS dependencies. */
/* Local-only integration fixture: real gateway/session classes, synthetic assignment repository. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { createRequire, Module } = require('node:module');
const { randomUUID } = require('node:crypto');
const ts = require('typescript');
const { io: connectProbe } = require('socket.io-client');
const backend = path.resolve(
  process.env.TRACKING_BACKEND_CHECKOUT ||
    path.join(__dirname, '../../../VietFlood'),
);
const backendRequire = createRequire(path.join(backend, 'package.json'));
const actors = {
  citizen: { id: 9101, role: 'citizen' },
  relief: { id: 9102, role: 'relief' },
  outsider: { id: 9103, role: 'relief' },
  privileged: { id: 9104, role: ['ad', 'min'].join('') },
};
function load(file, overrides = {}) {
  const filename = path.join(backend, file);
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      experimentalDecorators: true,
      emitDecoratorMetadata: false,
    },
    fileName: filename,
  }).outputText;
  const mod = new Module(filename, module);
  mod.filename = filename;
  const original = createRequire(filename);
  mod.require = (name) => overrides[name] || original(name);
  mod._compile(code, filename);
  return mod.exports;
}
async function startFixture() {
  const { Server } = backendRequire('socket.io');
  const { JwtService } = backendRequire('@nestjs/jwt');
  const sessionsModule = load(
    'apps/api-gateway/src/tracking/tracking-session.service.ts',
  );
  const { TrackingGateway } = load(
    'apps/api-gateway/src/tracking/tracking.gateway.ts',
    { './tracking-session.service': sessionsModule },
  );
  const previousSecret = process.env.JWT_SECRET;
  const secret = 'SYNTHETIC-loopback-only-' + randomUUID();
  process.env.JWT_SECRET = secret;
  const jwt = new JwtService();
  const row = {
    reportId: 9201,
    ownerId: actors.citizen.id,
    rescuerName: 'SYNTHETIC Cứu hộ An',
    assignmentId: 'synthetic-assignment-1',
    membershipId: 'synthetic-membership-1',
  };
  let authorized = true;
  const deliveries = new Map(),
    uploads = new Map();
  const repository = {
    trackingAssigned: async (id, reportId) =>
      authorized &&
      id === actors.relief.id &&
      (reportId === undefined || reportId === row.reportId)
        ? [{ ...row }]
        : [],
  };
  let service = new sessionsModule.TrackingSessionService(repository);
  let gateway = new TrackingGateway(jwt, service);
  const server = http.createServer((_req, res) => {
    res.writeHead(404);
    res.end('SYNTHETIC fixture has no operational HTTP API');
  });
  const io = new Server(server, {
    cors: { origin: 'http://127.0.0.1:3105' },
    transports: ['websocket'],
  });
  io.of('/tracking').on('connection', (socket) => {
    let id;
    try {
      id = jwt.verify(socket.handshake.auth?.token, {
        secret,
        algorithms: ['HS256'],
      }).sub;
    } catch {
      /* real gateway rejects */
    }
    socket.onAny((event) => {
      if (event === 'send-location')
        uploads.set(id, (uploads.get(id) || 0) + 1);
    });
    socket.onAnyOutgoing((event) => {
      if (event === 'receive-location')
        deliveries.set(id, (deliveries.get(id) || 0) + 1);
    });
    gateway.handleConnection(socket);
  });
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(4310, '127.0.0.1', resolve);
    });
  } catch (error) {
    io.close();
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
    throw error;
  }
  const actor = (name) => {
    const actor = actors[name];
    if (!actor) throw Error('Unknown synthetic actor');
    const username = 'SYNTHETIC-' + name;
    const profile = {
      ...actor,
      username,
      first_name: 'QA',
      last_name: 'Synthetic',
      name: username,
      email: name + '@example.invalid',
    };
    return {
      profile,
      token: jwt.sign(
        { ...profile, sub: actor.id },
        { secret, algorithm: 'HS256', expiresIn: '1h' },
      ),
    };
  };
  return {
    reportId: row.reportId,
    actor,
    probe: (name) =>
      new Promise((resolve, reject) => {
        const peer = connectProbe('http://127.0.0.1:4310/tracking', {
          auth: { token: actor(name).token },
          transports: ['websocket'],
          reconnection: false,
          autoConnect: false,
        });
        let ready = false;
        const timeout = setTimeout(() => {
          peer.close();
          reject(new Error('Synthetic probe did not settle'));
        }, 5000);
        const done = (result) => {
          clearTimeout(timeout);
          peer.removeAllListeners();
          peer.close();
          resolve(result);
        };
        peer.on('tracking-ready', () => {
          ready = true;
          peer.emit('tracking-request', { reportId: row.reportId });
        });
        peer.on('tracking-error', ({ reason }) => done({ ready, reason }));
        peer.on('disconnect', () => done({ ready, disconnected: true }));
        peer.on('connect_error', () => done({ ready, connectError: true }));
        peer.connect();
      }),
    reset: () => {
      io.of('/tracking').disconnectSockets(true);
      authorized = true;
      deliveries.clear();
      uploads.clear();
      // New scenario, new rate-limit/session buckets; production limits stay untouched.
      service = new sessionsModule.TrackingSessionService(repository);
      gateway = new TrackingGateway(jwt, service);
    },
    // Cut the transport underneath a client, as a lost network would.
    drop: (name) => {
      for (const socket of io.of('/tracking').sockets.values())
        if (jwt.decode(socket.handshake.auth.token).sub === actors[name].id)
          socket.conn.close();
    },
    revoke: () => {
      authorized = false;
    },
    counts: () =>
      Object.fromEntries(
        Object.entries(actors).map(([name, actor]) => [
          name,
          {
            delivered: deliveries.get(actor.id) || 0,
            uploaded: uploads.get(actor.id) || 0,
          },
        ]),
      ),
    close: async () => {
      await new Promise((resolve) => io.close(resolve));
      if (previousSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = previousSecret;
    },
  };
}
module.exports = { startFixture };
