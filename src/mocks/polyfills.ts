/*
 * Web APIs MSW 2.x uses (at module load or while mocking a request) that Hermes /
 * React Native 0.88 do not provide. Imported first by `./native`, so they only load when the
 * mock API is on (EXPO_PUBLIC_USE_MOCK_API) and never touch production builds.
 */

// `rettime` (an MSW dependency) runs `class TypedEvent extends MessageEvent`.
// React Native installs a global Event; build the MessageEvent subset on top of it.
if (typeof globalThis.MessageEvent === 'undefined') {
  class MessageEventPolyfill<T = unknown> extends Event {
    readonly data: T;
    readonly origin: string;
    readonly lastEventId: string;

    constructor(type: string, init?: MessageEventInit<T>) {
      super(type, init);
      this.data = init?.data as T;
      this.origin = String(init?.origin ?? '');
      this.lastEventId = String(init?.lastEventId ?? '');
    }
  }

  Object.defineProperty(globalThis, 'MessageEvent', {
    value: MessageEventPolyfill,
    writable: true,
    configurable: true,
  });
}

// `msw/lib/core/ws` runs `new BroadcastChannel(...)` to sync WebSocket mocks across browser tabs.
// The app has a single JS runtime, and a channel never receives its own messages,
// so a channel that delivers nothing is the faithful behaviour here.
if (typeof globalThis.BroadcastChannel === 'undefined') {
  class BroadcastChannelStub {
    readonly name: string;
    onmessage: ((event: MessageEvent) => void) | null = null;
    onmessageerror: ((event: MessageEvent) => void) | null = null;

    constructor(name: string) {
      this.name = String(name);
    }

    postMessage(_message: unknown): void {}
    close(): void {}
    addEventListener(): void {}
    removeEventListener(): void {}
    dispatchEvent(): boolean {
      return true;
    }
  }

  Object.defineProperty(globalThis, 'BroadcastChannel', {
    value: BroadcastChannelStub,
    writable: true,
    configurable: true,
  });
}

// The XHR interceptor checks `target instanceof XMLHttpRequestUpload` to tell `xhr.upload` events
// from the request's own. React Native builds `xhr.upload` from an unexported class; expose that class
// so the check sorts the events the same way it does in a browser.
if (typeof globalThis.XMLHttpRequestUpload === 'undefined') {
  const uploadClass = Object.getPrototypeOf(new XMLHttpRequest().upload).constructor;
  Object.defineProperty(globalThis, 'XMLHttpRequestUpload', {
    value: uploadClass,
    writable: true,
    configurable: true,
  });
}

// The XHR interceptor streams a mocked body through `response.body.getReader()` and treats a
// missing `body` as an empty response. React Native's Response (whatwg-fetch) has no `body`,
// so every mocked response reached axios as "". Expose a lazy stream: it reads a clone only when
// read, so `response.json()` / `.text()` keep working on the original.
const responseProto = globalThis.Response?.prototype;
if (responseProto && !('body' in responseProto) && typeof ReadableStream !== 'undefined') {
  const streams = new WeakMap<Response, ReadableStream<Uint8Array> | null>();
  Object.defineProperty(responseProto, 'body', {
    configurable: true,
    get(this: Response) {
      if (!streams.has(this)) {
        // whatwg-fetch keeps the raw body in `_bodyInit`; null/undefined means no body.
        const hasBody = (this as Response & { _bodyInit?: unknown })._bodyInit != null;
        const copy = hasBody ? this.clone() : null;
        streams.set(
          this,
          copy &&
            new ReadableStream<Uint8Array>({
              async pull(controller) {
                controller.enqueue(new Uint8Array(await copy.arrayBuffer()));
                controller.close();
              },
            }),
        );
      }
      return streams.get(this) ?? null;
    },
  });
}

export {};
