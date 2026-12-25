const QUEUE_KEY = "vibebridge_retry_queue_v1";

export function readRetryQueue() {
    try {
        const raw = JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
        return Array.isArray(raw) ? raw : [];
    } catch {
        return [];
    }
}

export function enqueueRetry(payload) {
    const queue = readRetryQueue();
    const item = {
        id: `rq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        createdAt: Date.now(),
        payload
    };
    const next = [...queue, item].slice(-20);
    try {
        localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
    } catch { }
    return next;
}

export function removeRetry(id) {
    const next = readRetryQueue().filter((x) => x.id !== id);
    try {
        localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
    } catch { }
    return next;
}

export async function flushRetryQueue(apiBase, onSuccess) {
    const queue = readRetryQueue();
    if (!queue.length || (typeof navigator !== "undefined" && !navigator.onLine)) {
        return queue;
    }

    let remaining = [...queue];
    for (const item of queue) {
        try {
            const res = await fetch(`${apiBase}/api/assist`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(item.payload)
            });
            if (!res.ok) continue;
            const data = await res.json();
            remaining = removeRetry(item.id);
            await onSuccess?.(item.payload, data);
        } catch {
            break;
        }
    }
    return remaining;
}