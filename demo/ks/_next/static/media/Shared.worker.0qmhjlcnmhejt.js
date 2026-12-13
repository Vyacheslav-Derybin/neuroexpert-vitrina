var __addDisposableResource = (this && this.__addDisposableResource) || function (env, value, async) {
    if (value !== null && value !== void 0) {
        if (typeof value !== "object" && typeof value !== "function") throw new TypeError("Object expected.");
        var dispose, inner;
        if (async) {
            if (!Symbol.asyncDispose) throw new TypeError("Symbol.asyncDispose is not defined.");
            dispose = value[Symbol.asyncDispose];
        }
        if (dispose === void 0) {
            if (!Symbol.dispose) throw new TypeError("Symbol.dispose is not defined.");
            dispose = value[Symbol.dispose];
            if (async) inner = dispose;
        }
        if (typeof dispose !== "function") throw new TypeError("Object not disposable.");
        if (inner) dispose = function() { try { inner.call(this); } catch (e) { return Promise.reject(e); } };
        env.stack.push({ value: value, dispose: dispose, async: async });
    }
    else if (async) {
        env.stack.push({ async: true });
    }
    return value;
};
var __disposeResources = (this && this.__disposeResources) || (function (SuppressedError) {
    return function (env) {
        function fail(e) {
            env.error = env.hasError ? new SuppressedError(e, env.error, "An error was suppressed during disposal.") : e;
            env.hasError = true;
        }
        var r, s = 0;
        function next() {
            while (r = env.stack.pop()) {
                try {
                    if (!r.async && s === 1) return s = 0, env.stack.push(r), Promise.resolve().then(next);
                    if (r.dispose) {
                        var result = r.dispose.call(r.value);
                        if (r.async) return s |= 2, Promise.resolve(result).then(next, function(e) { fail(e); return next(); });
                    }
                    else s |= 1;
                }
                catch (e) {
                    fail(e);
                }
            }
            if (s === 1) return env.hasError ? Promise.reject(env.error) : Promise.resolve();
            if (env.hasError) throw env.error;
        }
        return next();
    };
})(typeof SuppressedError === "function" ? SuppressedError : function (error, suppressed, message) {
    var e = new Error(message);
    return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
});
/// <reference lib="webworker" />
import { installPolyfills } from "@evolu/common/polyfills";
installPolyfills();
import { createUnknownError, createWebSocket, ok, waitForAbort, } from "@evolu/common";
import { consoleEntryOrErrorBroadcastChannelName, initSharedWorker, } from "@evolu/common/local-first";
import { createRun } from "../Task.js";
import { addUncaughtErrorListener, createBroadcastChannel, createOneTabSharedWorkerSelfPolyfill, createSharedWorkerSelf, createWorkerDeps, } from "../Worker.js";
// An unnamed dedicated worker is the one-tab SharedWorker polyfill for stored
// databases. Only this exact static name selects an instance-owned worker.
const isMemoryInstance = !("onconnect" in self) && self.name === "evolu-memory-instance";
const errors = isMemoryInstance
    ? null
    : createBroadcastChannel(consoleEntryOrErrorBroadcastChannelName);
// A stored worker broadcasts an uncaught error, including a Run defect, on the
// global channel, which a tab listens to once its own stored worker starts,
// after its storage check. Each such tab logs the error and sets it as its
// evoluError. A memory worker posts it on its own
// port, so only its instance's tab reports it.
addUncaughtErrorListener(self, (error) => {
    const unknownError = createUnknownError(error);
    if (errors)
        errors.postMessage({ type: "Error", error: unknownError });
    else
        self.postMessage({
            type: "Error",
            error: unknownError,
        });
});
const run = createRun({
    ...createWorkerDeps(),
    createWebSocket,
    lockManager: navigator.locks,
});
void run(async (run) => {
    const env_1 = { stack: [], error: void 0, hasError: false };
    try {
        if ("onconnect" in self) {
            const env_2 = { stack: [], error: void 0, hasError: false };
            try {
                const workerSelf = __addDisposableResource(env_2, createSharedWorkerSelf(self), false);
                // A panic closes the worker right away, so it drops later messages instead
                // of handling them on its disposed Run during cleanup, and tabs that
                // connect later start another worker. Its DbWorkers stop once the closed
                // worker's leader lock is released.
                const _closeOnPanic = __addDisposableResource(env_2, run.onAbort(() => {
                    workerSelf[Symbol.dispose]();
                }), false);
                const _ = __addDisposableResource(env_2, await run.ok(initSharedWorker(workerSelf)), true);
                return await run(waitForAbort);
            }
            catch (e_1) {
                env_2.error = e_1;
                env_2.hasError = true;
            }
            finally {
                const result_1 = __disposeResources(env_2);
                if (result_1)
                    await result_1;
            }
        }
        const workerSelf = __addDisposableResource(env_1, createOneTabSharedWorkerSelfPolyfill(self), false);
        // Like the native SharedWorker above.
        const _closeOnPanic = __addDisposableResource(env_1, run.onAbort(() => {
            workerSelf[Symbol.dispose]();
        }), false);
        if (isMemoryInstance) {
            const env_3 = { stack: [], error: void 0, hasError: false };
            try {
                // Private workers coexist with the stored one-tab polyfill and every
                // build: neither origin-wide lock protects a database they can share.
                const _ = __addDisposableResource(env_3, await run.ok(initSharedWorker(workerSelf, { mode: "memory-instance" })), true);
                return await run(waitForAbort);
            }
            catch (e_2) {
                env_3.error = e_2;
                env_3.hasError = true;
            }
            finally {
                const result_2 = __disposeResources(env_3);
                if (result_2)
                    await result_2;
            }
        }
        await navigator.locks.request("evolu-one-tab-sharedworker-polyfill", { ifAvailable: true, mode: "exclusive" }, async (lock) => {
            const env_4 = { stack: [], error: void 0, hasError: false };
            try {
                if (!lock) {
                    const message = {
                        type: "SharedWorkerUnsupported",
                    };
                    self.postMessage(message);
                    return;
                }
                const _ = __addDisposableResource(env_4, await run.ok(initSharedWorker(workerSelf)), true);
                await run(waitForAbort);
            }
            catch (e_4) {
                env_4.error = e_4;
                env_4.hasError = true;
            }
            finally {
                const result_3 = __disposeResources(env_4);
                if (result_3)
                    await result_3;
            }
        });
        return ok();
    }
    catch (e_3) {
        env_1.error = e_3;
        env_1.hasError = true;
    }
    finally {
        __disposeResources(env_1);
    }
});
