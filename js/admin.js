(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => 'S/ ' + Number(n).toFixed(2);
  const fmtDate = (iso) => new Date(iso).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
  const fmtDateTime = (iso) => new Date(iso).toLocaleString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  const monthName = (key) => {
    const [y, m] = key.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });
  };
  const ico = (name, cls) => VetIcons.svg(name, cls);
  const catArt = (cat, cls) => VetIcons.category(cat, cls);
  const STATUS_LABEL = { pagado: 'Pagado', preparando: 'Preparando', enviado: 'Enviado / listo', entregado: 'Entregado', cancelado: 'Cancelado' };
  const STATUS_CLASS = { pagado: 'warn', preparando: '', enviado: '', entregado: 'good', cancelado: 'bad' };

  const app = $('#adminRoot');
  let active = false;
  let me = null;

  async function api(url, method = 'GET', body) {
    try {
      return await LocalAPI.request(method, url, body);
    } catch (e) {
      if (e.status === 401 && me) { me = null; showLogin('Tu sesión venció. Inicia sesión de nuevo.'); }
      throw new Error(e.message || 'Ocurrió un error inesperado');
    }
  }

  function toast(msg, type = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = msg;
    $('#toasts').appendChild(el);
    setTimeout(() => el.remove(), 3600);
  }
  const fail = (e) => toast(e.message, 'err');
  function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function openModal(html, wide = false) {
    closeModal();
    const o = document.createElement('div');
    o.className = 'overlay';
    o.id = 'modalOverlay';
    o.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
    o.addEventListener('mousedown', (e) => { if (e.target === o) closeModal(); });
    $('#layer').appendChild(o);
    return o.firstElementChild;
  }
  const closeModal = () => $('#modalOverlay')?.remove();
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

  function confirmBox(message, okLabel = 'Confirmar') {
    return new Promise((resolve) => {
      const m = openModal(`<h2>¿Seguro?</h2><p>${esc(message)}</p>
        <div class="modal-actions"><button class="btn ghost" type="button" id="no">Cancelar</button><button class="btn danger" type="button" id="yes">${esc(okLabel)}</button></div>`);
      m.querySelector('#no').onclick = () => { closeModal(); resolve(false); };
      m.querySelector('#yes').onclick = () => { closeModal(); resolve(true); };
    });
  }

  // ---------- inicio de sesión ----------
  function showLogin(msg = '') {
    app.innerHTML = `<div class="login"><form class="box" id="loginForm">
      <h1 class="login-brand"><img class="admin-logo" src="img/logo.png" alt="Logo"> Panel de administración</h1><p class="sub">Ingresa para gestionar tu veterinaria.</p>
      ${msg ? `<div class="error-box">${esc(msg)}</div>` : ''}
      <div class="field"><label for="u">Usuario</label><input id="u" autocomplete="username" value="admin"></div>
      <div class="field"><label for="p">Contraseña</label><input id="p" type="password" autocomplete="current-password"></div>
      <div id="lerr"></div>
      <button class="btn block" type="submit">Ingresar</button>
      <p class="hint" style="margin-top:.8rem"><a href="#inicio">${ico('arrowLeft')} Volver a la tienda</a></p>
    </form></div>`;
    $('#p').focus();
    $('#loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        me = await api('/api/admin/login', 'POST', { username: $('#u').value, password: $('#p').value });
        showShell();
      } catch (err) {
        $('#lerr').innerHTML = `<div class="error-box">${esc(err.message)}</div>`;
      }
    });
  }

  // ---------- estructura ----------
  const NAV = [
    ['dashboard', 'chart', 'Resumen'],
    ['products', 'box', 'Productos'],
    ['orders', 'receipt', 'Pedidos'],
    ['subscribers', 'dog', 'Suscriptores'],
    ['draws', 'gift', 'Sorteo mensual'],
    ['settings', 'settings', 'Configuración'],
  ];

  function showShell() {
    app.innerHTML = `<div class="shell">
      <aside class="side"><div class="logo"><img class="admin-logo" src="img/logo.png" alt="Logo"> Administración</div>
        ${NAV.map(([k, i, l]) => `<a class="navlink" href="#/admin/${k}" data-nav="${k}">${ico(i)} ${l}</a>`).join('')}
        <div class="spacer"></div>
        <a class="small-link" href="#inicio">${ico('arrowLeft')} Ver tienda</a>
        <button class="small-link" id="logout" type="button">Cerrar sesión</button>
      </aside>
      <main class="content" id="content" tabindex="-1"></main></div>`;
    $('#logout').onclick = async () => { await api('/api/admin/logout', 'POST').catch(() => {}); me = null; showLogin(); };
    route();
  }

  const views = {};
  async function route() {
    if (!me) return;
    const key = location.hash.replace(/^#\/admin\/?/, '') || 'dashboard';
    const view = views[key] ? key : 'dashboard';
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === view));
    const c = $('#content');
    c.innerHTML = '<p class="hint">Cargando…</p>';
    try { await views[view](c); } catch (e) { if (me) c.innerHTML = `<div class="error-box">${esc(e.message)}</div>`; }
    if (me && me.mustChange && view !== 'settings') {
      c.insertAdjacentHTML('afterbegin', `<div class="notice" style="margin-bottom:1rem"><b>Cambia tu contraseña.</b> Sigues usando la clave inicial (admin123). Hazlo en <a href="#/admin/settings">Configuración</a>.</div>`);
    }
  }
  window.addEventListener('hashchange', () => { if (active) route(); });

  // ---------- resumen ----------
  views.dashboard = async (c) => {
    const d = await api('/api/admin/dashboard');
    const max = Math.max(1, ...d.months.map((m) => m.store + m.club));
    const draw = d.drawThisMonth;
    c.innerHTML = `<h1>Resumen</h1>
      <div class="cards">
        <div class="stat"><div class="n">${money(d.salesMonth)}</div><div class="l">Ventas de la tienda este mes</div></div>
        <div class="stat"><div class="n">${money(d.clubMonth)}</div><div class="l">Ingresos del Club este mes</div></div>
        <div class="stat"><div class="n">${d.pendingOrders}</div><div class="l">Pedidos por atender</div></div>
        <div class="stat"><div class="n">${d.activeSubscribers}</div><div class="l">Socios activos${d.expiringSoon ? ` (${d.expiringSoon} vencen en 7 días)` : ''}</div></div>
      </div>
      <div class="two">
        <div class="panel"><h2>Ingresos de los últimos 6 meses</h2>
          <div class="bars">${d.months.map((m) => {
            const tot = m.store + m.club;
            const h = Math.round((tot / max) * 100);
            return `<div class="bar-col" title="${esc(m.label)}: tienda ${money(m.store)}, club ${money(m.club)}"><small>${tot ? money(tot).replace('S/ ', '') : ''}</small>
              <div class="bar-stack" style="height:${Math.max(h, 1)}%"><i class="bar-store" style="height:${tot ? (m.store / tot) * 100 : 0}%"></i><i class="bar-club" style="height:${tot ? (m.club / tot) * 100 : 0}%"></i></div><small>${esc(m.label)}</small></div>`;
          }).join('')}</div>
          <div class="legend"><span><i class="bar-store"></i>Tienda</span><span><i class="bar-club"></i>Club</span></div>
        </div>
        <div class="panel"><h2>Sorteo de ${esc(monthName(d.currentMonth))}</h2>
          ${draw ? `<p>Ganador: <b>${esc(draw.winner.name)}</b> (${esc(draw.winner.code)})</p><p class="hint">Premio: ${esc(draw.prizeTitle)} — ${draw.delivered ? 'entregado' : 'pendiente de entrega'}</p>`
                 : `<p>Aún no se realizó el sorteo de este mes.</p><p style="margin-top:.8rem"><a class="btn small" href="#/admin/draws">Ir al sorteo</a></p>`}
        </div>
      </div>
      <div class="two">
        <div class="panel"><h2>Pedidos recientes</h2>
          ${d.recentOrders.length ? `<table><tbody>${d.recentOrders.map((o) => `<tr><td><b>${esc(o.code)}</b><br><span class="hint">${esc(o.name)}</span></td><td>${fmtDateTime(o.createdAt)}</td><td class="num">${money(o.total)}</td><td><span class="badge ${STATUS_CLASS[o.status]}">${STATUS_LABEL[o.status]}</span></td></tr>`).join('')}</tbody></table>` : '<p class="hint">Todavía no hay pedidos.</p>'}
        </div>
        <div class="panel"><h2>Stock bajo</h2>
          ${d.lowStock.length ? `<table><tbody>${d.lowStock.map((p) => `<tr><td>${esc(p.name)}</td><td class="num"><span class="badge ${p.stock === 0 ? 'bad' : 'warn'}">${p.stock === 0 ? 'Agotado' : p.stock + ' u.'}</span></td></tr>`).join('')}</tbody></table>` : '<p class="hint">Todo con buen stock.</p>'}
        </div>
      </div>`;
  };

  // ---------- productos ----------
  function resizeImage(file, targetW = 640, targetH = 480, preservePng = false, quality = 0.78) {
    return new Promise((resolve, reject) => {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return reject(new Error('Usa una imagen JPG, PNG o WEBP'));
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const cv = document.createElement('canvas');
        cv.width = targetW;
        cv.height = targetH;
        const ctx = cv.getContext('2d');
        const outMime = preservePng && file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        if (outMime === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, targetW, targetH);
        }
        const pad = Math.round(targetW * 0.04);
        const maxW = targetW - pad * 2;
        const maxH = targetH - pad * 2;
        const k = Math.min(maxW / img.width, maxH / img.height);
        const dw = Math.round(img.width * k);
        const dh = Math.round(img.height * k);
        const dx = Math.round((targetW - dw) / 2);
        const dy = Math.round((targetH - dh) / 2);
        ctx.drawImage(img, dx, dy, dw, dh);
        URL.revokeObjectURL(url);
        resolve(cv.toDataURL(outMime, quality));
      };
      img.onerror = () => reject(new Error('No se pudo leer la imagen'));
      img.src = url;
    });
  }

  views.products = async (c) => {
    let list = await api('/api/admin/products');
    const settings = await api('/api/admin/settings');
    const syncOn = typeof LocalAPI.hasLocalSync === 'function' ? await LocalAPI.hasLocalSync() : false;
    const cats = () => [...new Set(list.map((p) => p.category))].sort();
    let q = '';

    const draw = () => {
      const rows = list.filter((p) => !q || (p.name + ' ' + p.category).toLowerCase().includes(q));
      $('#pBody').innerHTML = rows.length
        ? rows.map((p) => `<tr>
          <td><div class="thumb-s">${p.image ? `<img src="${esc(p.image)}" alt="">` : catArt(p.category, 'ico-art-sm')}</div></td>
          <td><b>${esc(p.name)}</b><br><span class="hint">${esc(p.category)}${p.image && p.image.startsWith('img/') ? ` · <code>${esc(p.image)}</code>` : ''}</span></td>
          <td class="num">${money(p.price)}</td>
          <td class="num"><span class="badge ${p.stock === 0 ? 'bad' : p.stock <= settings.lowStockAlert ? 'warn' : ''}">${p.stock}</span></td>
          <td>${p.active ? '<span class="badge good">Visible</span>' : '<span class="badge">Oculto</span>'}${p.featured ? ' <span class="badge warn">Destacado</span>' : ''}</td>
          <td><div class="acts"><button class="btn ghost small" data-edit="${p.id}">Editar</button><button class="btn ghost small" data-del="${p.id}">Eliminar</button></div></td></tr>`).join('')
        : '<tr><td colspan="6" class="empty-row">No hay productos. Crea el primero con "Nuevo producto".</td></tr>';
    };

    const syncBanner = syncOn
      ? '<div class="notice" style="margin-bottom:1rem"><b>Guardado automático en carpeta <code>img/</code> activo.</b> Las imágenes que subas se guardan en <code>img/</code> y se sincroniza <code>js/catalog-data.js</code> para subir todo a Git.</div>'
      : '<div class="notice" style="margin-bottom:1rem"><b>Modo solo navegador:</b> abriste <code>index.html</code> directo. Para guardar imágenes automáticamente en la carpeta <code>img/</code> y prepararlas para Git, abre el sistema ejecutando <b>iniciar.bat</b>.</div>';

    c.innerHTML = `<div class="topline"><h1>Productos</h1><div class="tools"><input id="pq" type="search" placeholder="Buscar producto"><button class="btn" id="newP">+ Nuevo producto</button></div></div>
      ${syncBanner}
      <div class="table-wrap"><table><thead><tr><th></th><th>Producto</th><th class="num">Precio</th><th class="num">Stock</th><th>Estado</th><th></th></tr></thead><tbody id="pBody"></tbody></table></div>`;
    draw();
    $('#pq').oninput = (e) => { q = e.target.value.trim().toLowerCase(); draw(); };

    const form = (p = {}) => {
      let imageData = null;
      let removeImage = false;
      const m = openModal(`<h2>${p.id ? 'Editar producto' : 'Nuevo producto'}</h2>
        <form id="pf" novalidate>
          <div class="img-pick"><div class="prev" id="prev">${p.image ? `<img src="${esc(p.image)}" alt="">` : catArt(p.category, 'ico-art')}</div>
            <div><input type="file" id="pimg" accept="image/jpeg,image/png,image/webp"><p class="hint">${syncOn ? 'Se guardará automáticamente en la carpeta img/.' : 'Opcional. Se reduce automáticamente.'}</p>
            ${p.image ? '<button class="btn ghost small" type="button" id="rmImg" style="margin-top:.3rem">Quitar imagen</button>' : ''}</div></div>
          <div class="field"><label for="pn">Nombre</label><input id="pn" maxlength="120" value="${esc(p.name || '')}"></div>
          <div class="field"><label for="pd">Descripción corta (tarjeta)</label><textarea id="pd" maxlength="600">${esc(p.description || '')}</textarea></div>
          <div class="field"><label for="pdet">Descripción detallada (opcional, al abrir el producto)</label><textarea id="pdet" rows="4" maxlength="2000" placeholder="Ingredientes, medidas, modo de uso, recomendaciones…">${esc(p.details || '')}</textarea></div>
          <div class="row">
            <div class="field"><label for="pc">Categoría</label><input id="pc" list="cats" maxlength="40" value="${esc(p.category || '')}"><datalist id="cats">${cats().map((x) => `<option value="${esc(x)}">`).join('')}</datalist></div>
            <div class="field"><label for="pp">Precio (S/)</label><input id="pp" type="number" step="0.01" min="0" value="${p.price ?? ''}"></div>
          </div>
          <div class="row"><div class="field"><label for="ps">Stock</label><input id="ps" type="number" min="0" step="1" value="${p.stock ?? 0}"></div><div></div></div>
          <div class="checks"><label><input type="checkbox" id="pa" ${p.active === false ? '' : 'checked'}> Visible en la tienda</label><label><input type="checkbox" id="pf2" ${p.featured ? 'checked' : ''}> Destacado</label></div>
          <div id="perr"></div>
          <div class="modal-actions"><button class="btn ghost" type="button" id="pc2">Cancelar</button><button class="btn" type="submit" id="psave">Guardar</button></div>
        </form>`);
      m.querySelector('#pimg').onchange = async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        try {
          imageData = await resizeImage(f, syncOn ? 800 : 640, syncOn ? 600 : 480, syncOn, syncOn ? 0.85 : 0.75);
          removeImage = false;
          m.querySelector('#prev').innerHTML = `<img src="${imageData}" alt="">`;
        } catch (err) { fail(err); e.target.value = ''; }
      };
      const rm = m.querySelector('#rmImg');
      if (rm) rm.onclick = () => { removeImage = true; imageData = null; m.querySelector('#prev').innerHTML = catArt(m.querySelector('#pc').value, 'ico-art'); };
      m.querySelector('#pc2').onclick = closeModal;
      m.querySelector('#pf').addEventListener('submit', async (e) => {
        e.preventDefault();
        const saveBtn = m.querySelector('#psave');
        saveBtn.disabled = true;
        const body = {
          name: m.querySelector('#pn').value, description: m.querySelector('#pd').value, details: m.querySelector('#pdet').value, category: m.querySelector('#pc').value,
          price: m.querySelector('#pp').value, stock: m.querySelector('#ps').value,
          active: m.querySelector('#pa').checked, featured: m.querySelector('#pf2').checked, imageData, removeImage,
        };
        try {
          const saved = p.id ? await api(`/api/admin/products/${p.id}`, 'PUT', body) : await api('/api/admin/products', 'POST', body);
          list = p.id ? list.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...list];
          closeModal(); draw(); toast(syncOn && imageData ? 'Producto e imagen guardados en img/' : 'Producto guardado', 'ok');
        } catch (err) {
          saveBtn.disabled = false;
          m.querySelector('#perr').innerHTML = `<div class="error-box">${esc(err.message)}</div>`;
        }
      });
    };

    $('#newP').onclick = () => form();
    $('#pBody').onclick = async (e) => {
      const ed = e.target.closest('[data-edit]');
      const del = e.target.closest('[data-del]');
      if (ed) form(list.find((p) => p.id === Number(ed.dataset.edit)));
      if (del) {
        const p = list.find((x) => x.id === Number(del.dataset.del));
        if (!(await confirmBox(`Se eliminará "${p.name}". Los pedidos anteriores conservan su detalle. Si solo quieres dejar de venderlo, mejor ocúltalo.`, 'Eliminar'))) return;
        try { await api(`/api/admin/products/${p.id}`, 'DELETE'); list = list.filter((x) => x.id !== p.id); draw(); toast('Producto eliminado', 'ok'); } catch (err) { fail(err); }
      }
    };
  };

  // ---------- pedidos ----------
  views.orders = async (c) => {
    let filter = '';
    let list = [];
    const load = async () => { list = await api('/api/admin/orders' + (filter ? `?status=${filter}` : '')); draw(); };
    const draw = () => {
      $('#oBody').innerHTML = list.length
        ? list.map((o) => `<tr>
          <td><b>${esc(o.code)}</b><br><span class="hint">${fmtDateTime(o.createdAt)}</span></td>
          <td>${esc(o.customer.name)}<br><span class="hint">${esc(o.customer.phone)}</span></td>
          <td>${o.deliveryMethod === 'pickup' ? 'Recojo' : 'Envío'}</td>
          <td class="num"><b>${money(o.total)}</b></td>
          <td>${o.status === 'cancelado' ? '<span class="badge bad">Cancelado</span>' : `<select data-status="${o.id}" aria-label="Estado del pedido ${esc(o.code)}">${Object.keys(STATUS_LABEL).map((s) => `<option value="${s}" ${s === o.status ? 'selected' : ''}>${STATUS_LABEL[s]}</option>`).join('')}</select>`}</td>
          <td><button class="btn ghost small" data-view="${o.id}">Ver detalle</button></td></tr>`).join('')
        : '<tr><td colspan="6" class="empty-row">No hay pedidos con este filtro.</td></tr>';
    };
    c.innerHTML = `<div class="topline"><h1>Pedidos</h1><div class="tools"><select id="of" aria-label="Filtrar por estado"><option value="">Todos los estados</option>${Object.keys(STATUS_LABEL).map((s) => `<option value="${s}">${STATUS_LABEL[s]}</option>`).join('')}</select></div></div>
      <div class="table-wrap"><table><thead><tr><th>Pedido</th><th>Cliente</th><th>Entrega</th><th class="num">Total</th><th>Estado</th><th></th></tr></thead><tbody id="oBody"></tbody></table></div>`;
    await load();
    $('#of').onchange = (e) => { filter = e.target.value; load().catch(fail); };
    $('#oBody').onchange = async (e) => {
      const sel = e.target.closest('[data-status]');
      if (!sel) return;
      const o = list.find((x) => x.id === Number(sel.dataset.status));
      if (sel.value === 'cancelado' && !(await confirmBox(`Se cancelará ${o.code} y se devolverá el stock de sus productos. No se puede deshacer.`, 'Cancelar pedido'))) { sel.value = o.status; return; }
      try { await api(`/api/admin/orders/${o.id}/status`, 'PUT', { status: sel.value }); toast('Estado actualizado', 'ok'); await load(); } catch (err) { fail(err); sel.value = o.status; }
    };
    $('#oBody').onclick = (e) => {
      const v = e.target.closest('[data-view]');
      if (!v) return;
      const o = list.find((x) => x.id === Number(v.dataset.view));
      const wa = o.customer.phone.replace(/\D/g, '');
      const m = openModal(`<h2>Pedido ${esc(o.code)}</h2>
        <dl class="kv"><dt>Cliente</dt><dd>${esc(o.customer.name)}</dd><dt>Teléfono</dt><dd>${esc(o.customer.phone)} ${wa ? `<a target="_blank" rel="noopener" href="https://wa.me/${wa.length === 9 ? '51' + wa : wa}">WhatsApp</a>` : ''}</dd>
        <dt>Correo</dt><dd>${esc(o.customer.email)}</dd><dt>Entrega</dt><dd>${o.deliveryMethod === 'pickup' ? 'Recojo en tienda' : esc(o.customer.address)}</dd>
        ${o.customer.notes ? `<dt>Indicaciones</dt><dd>${esc(o.customer.notes)}</dd>` : ''}<dt>Pago</dt><dd>${esc(o.payment.method)} — ${esc(o.payment.reference)}</dd>
        ${o.memberCode ? `<dt>Socio</dt><dd>${esc(o.memberCode)}</dd>` : ''}</dl>
        <table><thead><tr><th>Producto</th><th class="num">Cant.</th><th class="num">Total</th></tr></thead><tbody>
        ${o.items.map((i) => `<tr><td>${esc(i.name)}</td><td class="num">${i.qty}</td><td class="num">${money(i.total)}</td></tr>`).join('')}
        <tr><td colspan="2" class="num">Subtotal</td><td class="num">${money(o.subtotal)}</td></tr>
        ${o.discount ? `<tr><td colspan="2" class="num">Descuento de socio</td><td class="num">− ${money(o.discount)}</td></tr>` : ''}
        <tr><td colspan="2" class="num">Envío</td><td class="num">${money(o.shipping)}</td></tr>
        <tr><td colspan="2" class="num"><b>Total</b></td><td class="num"><b>${money(o.total)}</b></td></tr></tbody></table>
        <div class="modal-actions"><button class="btn" type="button" id="cl">Cerrar</button></div>`, true);
      m.querySelector('#cl').onclick = closeModal;
    };
  };

  // ---------- suscriptores ----------
  views.subscribers = async (c) => {
    let list = await api('/api/admin/subscribers');
    let q = '';
    const draw = () => {
      const rows = list.filter((s) => !q || (s.name + s.email + s.code + (s.petName || '')).toLowerCase().includes(q));
      $('#sBody').innerHTML = rows.length
        ? rows.map((s) => `<tr>
          <td><b>${esc(s.name)}</b><br><span class="hint">${s.petName ? ico('paw') + ' ' + esc(s.petName) : ''}</span></td>
          <td>${esc(s.email)}<br><span class="hint">${esc(s.phone)}</span></td>
          <td>${esc(s.code)}</td><td>${fmtDate(s.expiresAt)}</td>
          <td>${s.status === 'cancelled' ? '<span class="badge bad">Cancelado</span>' : s.active ? '<span class="badge good">Activo</span>' : '<span class="badge warn">Vencido</span>'}</td>
          <td><div class="acts"><button class="btn ghost small" data-act="extend" data-id="${s.id}">+ período</button>
          ${s.status === 'cancelled' || !s.active ? `<button class="btn ghost small" data-act="reactivate" data-id="${s.id}">Reactivar</button>` : `<button class="btn ghost small" data-act="cancel" data-id="${s.id}">Cancelar</button>`}</div></td></tr>`).join('')
        : '<tr><td colspan="6" class="empty-row">Todavía no hay suscriptores. Aparecerán cuando alguien se una al Club desde la tienda.</td></tr>';
    };
    c.innerHTML = `<div class="topline"><h1>Suscriptores</h1><div class="tools"><input id="sq" type="search" placeholder="Buscar socio"><button class="btn ghost" id="csvBtn" type="button">Descargar Excel (CSV)</button></div></div>
      <div class="table-wrap"><table><thead><tr><th>Socio</th><th>Contacto</th><th>Código</th><th>Vence</th><th>Estado</th><th></th></tr></thead><tbody id="sBody"></tbody></table></div>`;
    draw();
    $('#sq').oninput = (e) => { q = e.target.value.trim().toLowerCase(); draw(); };
    $('#csvBtn').onclick = async () => {
      try { const { csv } = await api('/api/admin/subscribers.csv'); download('suscriptores.csv', csv, 'text/csv;charset=utf-8'); } catch (err) { fail(err); }
    };
    $('#sBody').onclick = async (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const s = list.find((x) => x.id === Number(b.dataset.id));
      if (b.dataset.act === 'cancel' && !(await confirmBox(`${s.name} dejará de participar en los sorteos y no tendrá descuento.`, 'Cancelar membresía'))) return;
      try {
        const upd = await api(`/api/admin/subscribers/${s.id}`, 'PUT', { action: b.dataset.act });
        list = list.map((x) => (x.id === upd.id ? upd : x));
        draw(); toast('Socio actualizado', 'ok');
      } catch (err) { fail(err); }
    };
  };

  // ---------- sorteo ----------
  views.draws = async (c) => {
    const { draws, eligible, currentMonth } = await api('/api/admin/draws');
    const settings = await api('/api/admin/settings');
    const done = draws.find((d) => d.month === currentMonth);

    const drawRow = (d) => {
      const wa = d.winner.phone.replace(/\D/g, '');
      return `<tr><td>${esc(monthName(d.month))}</td><td>${esc(d.prizeTitle)}</td>
        <td><b>${esc(d.winner.name)}</b><br><span class="hint">${esc(d.winner.code)} · ${esc(d.winner.phone)}</span></td>
        <td class="num">${d.eligibleCount}</td>
        <td><label style="display:flex;gap:.4rem;align-items:center"><input type="checkbox" data-deliver="${d.id}" ${d.delivered ? 'checked' : ''}> Entregado</label></td>
        <td><div class="acts">${wa ? `<a class="btn ghost small" target="_blank" rel="noopener" href="https://wa.me/${wa.length === 9 ? '51' + wa : wa}">Avisar</a>` : ''}<button class="btn ghost small" data-annul="${d.id}">Anular</button></div></td></tr>`;
    };

    c.innerHTML = `<h1>Sorteo mensual</h1>
      <div class="two">
        <div class="panel"><h2>Premio de ${esc(monthName(currentMonth))}</h2>
          <form id="prizeForm" novalidate>
            <div class="field"><label for="pt">Premio</label><input id="pt" maxlength="120" value="${esc(settings.prize.title)}" placeholder="Ej.: Baño y corte gratis + bolsa de alimento"></div>
            <div class="field"><label for="pdsc">Descripción (se muestra en la tienda)</label><textarea id="pdsc" maxlength="300">${esc(settings.prize.description)}</textarea></div>
            <button class="btn ghost" type="submit">Guardar premio</button>
          </form>
        </div>
        <div class="panel draw-box" id="drawBox">
          <h2>Realizar sorteo</h2>
          <p class="hint">Participan los socios con membresía activa al momento del sorteo.</p>
          <p style="margin:.6rem 0"><b style="font-size:1.6rem">${eligible}</b> socios participando</p>
          <div class="draw-stage" id="stage" aria-live="polite"></div>
          <div id="drawResult"></div>
          <button class="btn gold" id="runDraw" ${done || !eligible ? 'disabled' : ''}>${ico('gift')} Sortear ahora</button>
          <p class="hint" style="margin-top:.6rem">${done ? 'El sorteo de este mes ya se realizó. Si hay un error, anúlalo en el historial.' : !eligible ? 'Necesitas al menos un socio activo.' : 'Solo se puede sortear una vez por mes.'}</p>
        </div>
      </div>
      <div class="panel"><h2>Historial de sorteos</h2>
        <div class="table-wrap" style="border:0"><table><thead><tr><th>Mes</th><th>Premio</th><th>Ganador</th><th class="num">Participantes</th><th>Premio</th><th></th></tr></thead>
        <tbody id="dBody">${draws.length ? draws.map(drawRow).join('') : '<tr><td colspan="6" class="empty-row">Aún no se hizo ningún sorteo.</td></tr>'}</tbody></table></div></div>`;

    $('#prizeForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/admin/settings', 'PUT', { ...settings, prize: { title: $('#pt').value, description: $('#pdsc').value } });
        toast('Premio guardado', 'ok');
      } catch (err) { fail(err); }
    });

    $('#runDraw').onclick = async () => {
      if (!(await confirmBox(`Se sorteará "${$('#pt').value || settings.prize.title}" entre ${eligible} socios. Se hace una sola vez al mes.`, 'Sortear'))) return;
      const btn = $('#runDraw');
      btn.disabled = true;
      try {
        // guarda el premio mostrado antes de sortear
        await api('/api/admin/settings', 'PUT', { ...settings, prize: { title: $('#pt').value, description: $('#pdsc').value } });
        const { draw, names } = await api('/api/admin/draws/run', 'POST');
        const stage = $('#stage');
        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!reduce && names.length > 1) {
          const t0 = Date.now();
          await new Promise((resolve) => {
            const iv = setInterval(() => {
              stage.textContent = names[Math.floor(Math.random() * names.length)];
              if (Date.now() - t0 > 2600) { clearInterval(iv); resolve(); }
            }, 90);
          });
        }
        stage.textContent = '';
        $('#drawResult').innerHTML = `<div class="winner-card"><small>¡Ganador de ${esc(monthName(draw.month))}!</small><h3>${ico('trophy')} ${esc(draw.winner.name)}</h3>
          <p>${draw.winner.petName ? 'Mascota: ' + esc(draw.winner.petName) + ' · ' : ''}${esc(draw.winner.code)}</p><p>${esc(draw.winner.phone)} · ${esc(draw.winner.email)}</p></div>`;
        toast('Sorteo realizado y guardado', 'ok');
        setTimeout(() => route(), 4500);
      } catch (err) { fail(err); btn.disabled = false; }
    };

    $('#dBody').onchange = async (e) => {
      const ch = e.target.closest('[data-deliver]');
      if (!ch) return;
      try { await api(`/api/admin/draws/${ch.dataset.deliver}`, 'PUT', { delivered: ch.checked }); toast(ch.checked ? 'Marcado como entregado' : 'Marcado como pendiente', 'ok'); } catch (err) { fail(err); ch.checked = !ch.checked; }
    };
    $('#dBody').onclick = async (e) => {
      const a = e.target.closest('[data-annul]');
      if (!a) return;
      if (!(await confirmBox('El sorteo se borra del historial y podrás repetirlo si es de este mes. No se puede deshacer.', 'Anular sorteo'))) return;
      try { await api(`/api/admin/draws/${a.dataset.annul}`, 'DELETE'); toast('Sorteo anulado', 'ok'); route(); } catch (err) { fail(err); }
    };
  };

  // ---------- configuración ----------
  views.settings = async (c) => {
    const s = await api('/api/admin/settings');
    const syncOn = typeof LocalAPI.hasLocalSync === 'function' ? await LocalAPI.hasLocalSync() : false;
    c.innerHTML = `<h1>Configuración</h1>
      <form id="setForm" novalidate>
        <div class="panel"><h2>Datos de la veterinaria</h2>
          <div class="row"><div class="field"><label for="sn">Nombre</label><input id="sn" maxlength="60" value="${esc(s.storeName)}"></div><div class="field"><label for="sw">WhatsApp (con código de país, ej. 51999999999)</label><input id="sw" maxlength="20" value="${esc(s.whatsapp)}"></div></div>
          <div class="field"><label for="st">Frase de bienvenida</label><input id="st" maxlength="140" value="${esc(s.tagline)}"></div>
          <div class="row"><div class="field"><label for="sp">Teléfono</label><input id="sp" maxlength="30" value="${esc(s.phone)}"></div><div class="field"><label for="se">Correo</label><input id="se" maxlength="120" value="${esc(s.email)}"></div></div>
          <div class="row"><div class="field"><label for="sa">Dirección</label><input id="sa" maxlength="160" value="${esc(s.address)}"></div><div class="field"><label for="sh">Horario</label><input id="sh" maxlength="80" value="${esc(s.hours)}"></div></div>
        </div>
        <div class="panel"><h2>Envíos e inventario</h2>
          <div class="row"><div class="field"><label for="df">Costo de envío (S/)</label><input id="df" type="number" step="0.01" min="0" value="${s.deliveryFee}"></div><div class="field"><label for="fs">Envío gratis desde (S/)</label><input id="fs" type="number" step="0.01" min="0" value="${s.freeShippingFrom}"></div></div>
          <div class="field"><label for="ls">Avisar de stock bajo cuando queden (unidades o menos)</label><input id="ls" type="number" min="0" step="1" value="${s.lowStockAlert}" style="max-width:160px"></div>
        </div>
        <div class="panel"><h2>Club mensual</h2>
          <div class="row"><div class="field"><label for="cn">Nombre del club</label><input id="cn" maxlength="40" value="${esc(s.subscription.name)}"></div><div class="field"><label for="cp">Precio de la membresía (S/)</label><input id="cp" type="number" step="0.01" min="0" value="${s.subscription.price}"></div></div>
          <div class="row"><div class="field"><label for="cd">Duración (días)</label><input id="cd" type="number" min="1" step="1" value="${s.subscription.durationDays}"></div><div class="field"><label for="cx">Descuento para socios (%)</label><input id="cx" type="number" min="0" max="50" step="1" value="${s.subscription.discountPercent}"></div></div>
          <div class="field"><label for="cb">Beneficios (uno por línea)</label><textarea id="cb" rows="4">${esc(s.subscription.benefits.join('\n'))}</textarea></div>
          <p class="hint">El premio del mes se edita en la sección Sorteo mensual.</p>
        </div>
        <div id="serr"></div>
        <button class="btn" type="submit">Guardar cambios</button>
      </form>
      <div class="panel" style="margin-top:1.4rem"><h2>Cambiar contraseña</h2>
        <form id="pwForm" novalidate style="max-width:420px">
          <div class="field"><label for="pw1">Contraseña actual</label><input id="pw1" type="password" autocomplete="current-password"></div>
          <div class="field"><label for="pw2">Nueva contraseña (mínimo 8 caracteres)</label><input id="pw2" type="password" autocomplete="new-password"></div>
          <div id="pwerr"></div>
          <button class="btn ghost" type="submit">Cambiar contraseña</button>
        </form></div>
      <div class="panel"><h2>Respaldo y sincronización</h2>
        <p class="hint" style="margin-bottom:.8rem">${syncOn ? 'Tus productos, imágenes en <code>img/</code>, ajustes, premio y ganadores se guardan en <code>js/catalog-data.js</code> para que se vean al abrir <code>index.html</code> o subir a Git.' : 'Todo se guarda en este navegador. Descarga un respaldo seguido (y antes de limpiar el historial o cambiar de navegador). Puedes restaurarlo aquí mismo.'}</p>
        <div class="acts">${syncOn ? '<button class="btn" type="button" id="syncNow">Sincronizar con index.html y Git</button>' : ''}<button class="btn ${syncOn ? 'ghost' : ''}" type="button" id="bkDown">Descargar respaldo</button>
        <label class="btn ghost" for="bkFile" style="cursor:pointer">Restaurar desde archivo</label><input type="file" id="bkFile" accept="application/json,.json" class="sr-only"></div></div>`;

    $('#setForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/admin/settings', 'PUT', {
          storeName: $('#sn').value, whatsapp: $('#sw').value, tagline: $('#st').value, phone: $('#sp').value, email: $('#se').value,
          address: $('#sa').value, hours: $('#sh').value, deliveryFee: $('#df').value, freeShippingFrom: $('#fs').value, lowStockAlert: $('#ls').value,
          subscription: { name: $('#cn').value, price: $('#cp').value, durationDays: $('#cd').value, discountPercent: $('#cx').value, benefits: $('#cb').value.split('\n') },
          prize: s.prize,
        });
        $('#serr').innerHTML = '';
        toast('Configuración guardada', 'ok');
      } catch (err) { $('#serr').innerHTML = `<div class="error-box">${esc(err.message)}</div>`; }
    });

    const syncBtn = $('#syncNow');
    if (syncBtn) syncBtn.onclick = async () => {
      try { await api('/api/admin/sync', 'POST'); toast('Catálogo sincronizado con index.html y Git', 'ok'); } catch (err) { fail(err); }
    };
    $('#bkDown').onclick = async () => {
      try { const { data } = await api('/api/admin/backup'); download(`respaldo-veterinaria-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data), 'application/json'); toast('Respaldo descargado', 'ok'); } catch (err) { fail(err); }
    };
    $('#bkFile').onchange = async (e) => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      try {
        const data = JSON.parse(await f.text());
        if (!(await confirmBox('Se reemplazarán TODOS los datos actuales (productos, pedidos, socios y sorteos) por los del archivo.', 'Restaurar'))) return;
        await api('/api/admin/restore', 'POST', { data });
        toast('Respaldo restaurado', 'ok');
        route();
      } catch (err) { fail(err.name === 'SyntaxError' ? new Error('El archivo no es un respaldo válido') : err); }
    };

    $('#pwForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/admin/password', 'POST', { current: $('#pw1').value, next: $('#pw2').value });
        me.mustChange = false;
        $('#pw1').value = ''; $('#pw2').value = ''; $('#pwerr').innerHTML = '';
        toast('Contraseña cambiada', 'ok');
      } catch (err) { $('#pwerr').innerHTML = `<div class="error-box">${esc(err.message)}</div>`; }
    });
  };

  // ---------- arranque ----------
  async function open() {
    active = true;
    document.title = 'Panel de administración';
    try { me = await api('/api/admin/me'); showShell(); } catch { me = null; showLogin(); }
  }
  function close() { active = false; closeModal(); }
  window.VetAdmin = { open, close };
})();
