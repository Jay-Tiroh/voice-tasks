let operationQueue: Promise<void> = Promise.resolve();

export function enqueueOperation<T>(operation: () => Promise<T>): Promise<T> {
  const next = operationQueue.then(
    () => operation(),
    () => operation(),
  );

  operationQueue = next.then(
    () => undefined,
    () => undefined,
  );

  return next;
}
