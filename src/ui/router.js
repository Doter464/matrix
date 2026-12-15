// @ts-check

/**
 * Hash routes like #/today, so every screen has its own link and the back
 * button works without a server.
 * @param {string[]} ids known screen ids
 * @param {string} fallback id used for an empty or unknown hash
 * @param {(id: string) => void} onRoute
 */
export function createRouter(ids, fallback, onRoute) {
  const current = () => {
    const id = window.location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
    return ids.includes(id) ? id : fallback;
  };
  window.addEventListener('hashchange', () => onRoute(current()));
  return {
    current,
    /** @param {string} id */
    navigate(id) {
      if (current() === id) onRoute(id);
      else window.location.hash = `#/${id}`;
    },
  };
}
