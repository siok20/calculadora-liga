// Pronósticos en localStorage. `storage` se recibe como parámetro para poder testear con uno falso.

export function loadPredictions(storage, key) {
  try {
    const data = JSON.parse(storage.getItem(key));
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch {
    return {}; // JSON roto o storage bloqueado: se arranca sin pronósticos en vez de romper la página.
  }
}

export function savePredictions(storage, key, predictions) {
  try {
    storage.setItem(key, JSON.stringify(predictions));
  } catch {
    // Storage lleno o bloqueado (modo privado): los pronósticos siguen en memoria.
  }
}
