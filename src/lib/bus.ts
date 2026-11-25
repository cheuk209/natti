type Listener = () => void;

const listeners = new Set<Listener>();

export function emit(event: string): void {
  if (event === 'data-changed') {
    for (const l of listeners) {
      l();
    }
  }
}

export function on(event: string, listener: Listener): () => void {
  if (event !== 'data-changed') {
    return () => {};
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
