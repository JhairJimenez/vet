// Alterna entre la tienda (portada) y el panel de administración según la dirección (#/admin).
(() => {
  'use strict';
  const storeRoot = document.getElementById('storeRoot');
  const adminRoot = document.getElementById('adminRoot');
  let wasAdmin = false;

  function sync() {
    const isAdmin = location.hash.startsWith('#/admin');
    storeRoot.hidden = isAdmin;
    adminRoot.hidden = !isAdmin;
    if (isAdmin && !wasAdmin) {
      window.scrollTo(0, 0);
      window.VetAdmin.open();
    } else if (!isAdmin && wasAdmin) {
      window.VetAdmin.close();
      window.VetStore.reload();
      const target = location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null;
      if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
    }
    wasAdmin = isAdmin;
  }

  window.addEventListener('hashchange', sync);
  sync();
})();
