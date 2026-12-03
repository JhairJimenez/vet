(() => {
  'use strict';
  // ---------- utilidades ----------
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => 'S/ ' + Number(n).toFixed(2);
  const fmtDate = (iso) => new Date(iso).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' });
  const monthName = (key) => {
    const [y, m] = key.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });
  };

  async function api(url, body) {
    try {
      return await LocalAPI.request(body ? 'POST' : 'GET', url, body);
    } catch (e) {
      throw new Error(e.message || 'Ocurrió un error inesperado');
    }
  }

  function toast(msg, type = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = msg;
    $('#toasts').appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }

  const ico = (name, cls) => VetIcons.svg(name, cls);
  const catArt = (cat, cls) => VetIcons.category(cat, cls);

  // ---------- estado ----------
  let store = { settings: {}, categories: [], products: [], winners: [] };
  let category = 'Todos';
  let query = '';
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem('cart') || '[]'); } catch { cart = []; }
  let memberCode = sessionStorage.getItem('memberCode') || '';
  let quote = null;

  const saveCart = () => { try { localStorage.setItem('cart', JSON.stringify(cart)); } catch { /* sin almacenamiento */ } };
  const cartCount = () => cart.reduce((a, i) => a + i.qty, 0);
  const productById = (id) => store.products.find((p) => p.id === id);

  // ---------- ventanas ----------
  function openModal(html, { wide = false, className = '' } = {}) {
    closeModal();
    const o = document.createElement('div');
    o.className = 'overlay';
    o.id = 'modalOverlay';
    o.innerHTML = `<div class="modal ${wide ? 'wide' : ''} ${className}" role="dialog" aria-modal="true">${html}</div>`;
    o.addEventListener('mousedown', (e) => { if (e.target === o) closeModal(); });
    $('#layer').appendChild(o);
    const first = o.querySelector('input:not([type=radio]), button');
    if (first) first.focus();
    return o.firstElementChild;
  }
  function closeModal() { const o = $('#modalOverlay'); if (o) o.remove(); }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if ($('#modalOverlay')) closeModal(); else closeCart();
  });

  // ---------- portada ----------
  function renderPage() {
    const s = store.settings;
    document.title = `${s.storeName} — Tienda`;
    $('#brandName').textContent = s.storeName;
    $('#tagline').textContent = s.tagline;
    $('#prizeTitle').textContent = s.prize.title || 'Premio por definir';
    $('#prizeDesc').textContent = s.prize.description || '';
    $('#facts').innerHTML = `<span>${ico('clock')} <b>${esc(s.hours)}</b></span><span>${ico('pin')} <b>${esc(s.address)}</b></span>`;
    $('#shipInfo').textContent = `Envío ${money(s.deliveryFee)} — gratis desde ${money(s.freeShippingFrom)}. También puedes recoger en tienda.`;

    const sub = s.subscription;
    $('#clubName').textContent = sub.name;
    $('#benefits').innerHTML = sub.benefits.map((b) => `<li>${ico('paw', 'benefit-ico')}${esc(b)}</li>`).join('');
    $('#clubPrice').textContent = money(sub.price);
    $('#clubDuration').textContent = `cada ${sub.durationDays} días`;

    $('#winners').innerHTML = store.winners.length
      ? store.winners.map((w) => `<li><b>${esc(w.winner)}</b>${esc(w.prize)} — ${esc(monthName(w.month))}</li>`).join('')
      : '<li class="none">El primer sorteo se realiza a fin de mes. ¡Suscríbete y participa!</li>';

    $('#fName').textContent = s.storeName;
    $('#fAddress').textContent = s.address;
    $('#fHours').textContent = s.hours;
    $('#fPhone').textContent = s.phone ? 'Tel. ' + s.phone : '';
    $('#fEmail').textContent = s.email;
    const wa = $('#fWa');
    if (s.whatsapp) wa.href = 'https://wa.me/' + s.whatsapp; else wa.hidden = true;
    const waFloat = $('#waFloat');
    if (waFloat) {
      if (s.whatsapp) { waFloat.href = 'https://wa.me/' + s.whatsapp; waFloat.hidden = false; }
      else waFloat.hidden = true;
    }
  }

  function renderPills() {
    const all = ['Todos', ...store.categories];
    $('#pills').innerHTML = all
      .map((c) => `<button class="pill" type="button" data-cat="${esc(c)}" aria-pressed="${c === category}">${esc(c)}</button>`)
      .join('');
  }

  function renderGrid() {
    const q = query.trim().toLowerCase();
    const list = store.products.filter(
      (p) => (category === 'Todos' || p.category === category) && (!q || (p.name + ' ' + p.description).toLowerCase().includes(q))
    );
    if (!list.length) {
      $('#grid').innerHTML = '<div class="empty" style="grid-column:1/-1">No encontramos productos con ese filtro. Prueba con otra categoría o palabra.</div>';
      return;
    }
    $('#grid').innerHTML = list
      .map((p, idx) => {
        const out = p.stock <= 0;
        const flag = out ? '<span class="badge bad flag">Agotado</span>' : p.stock <= 5 ? `<span class="badge warn flag">Quedan ${p.stock}</span>` : p.featured ? '<span class="badge flag" style="background:var(--marigold);color:#2b2000">Destacado</span>' : '';
        return `<article class="product animate-in" style="--d:${Math.min(idx, 12) * 35}ms" data-open="${p.id}" tabindex="0" aria-label="Ver detalle de ${esc(p.name)}">
          <div class="pic">${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">` : catArt(p.category)}${flag}<span class="zoom-hint" aria-hidden="true">${ico('search')} Ver detalle</span></div>
          <div class="body">
            <h3>${esc(p.name)}</h3>
            <p class="desc">${esc(p.description)}</p>
            <div class="buy"><span class="price">${money(p.price)}</span>
              <button class="btn small" type="button" data-add="${p.id}" ${out ? 'disabled' : ''}>${out ? 'Sin stock' : 'Agregar'}</button></div>
          </div></article>`;
      })
      .join('');
  }

  $('#pills').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    category = b.dataset.cat;
    renderPills();
    renderGrid();
  });
  $('#search').addEventListener('input', (e) => { query = e.target.value; renderGrid(); });
  $('#grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (b) { addToCart(Number(b.dataset.add), 1, b); return; }
    const card = e.target.closest('[data-open]');
    if (card) openProductDetail(Number(card.dataset.open));
  });
  $('#grid').addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-open]')) {
      e.preventDefault();
      openProductDetail(Number(e.target.dataset.open));
    }
  });

  // ---------- animaciones y detalle de producto ----------
  const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function bumpCart() {
    const btn = $('#cartBtn');
    const cnt = $('#cartCount');
    [btn, cnt].forEach((el) => {
      if (!el) return;
      el.classList.remove('bump');
      void el.offsetWidth;
      el.classList.add('bump');
    });
  }

  function flyToCart(sourceEl, product) {
    if (prefersReducedMotion() || !sourceEl) { bumpCart(); return; }
    const cartBtn = $('#cartBtn');
    if (!cartBtn) return;
    const from = sourceEl.getBoundingClientRect();
    const to = cartBtn.getBoundingClientRect();
    const dot = document.createElement('div');
    dot.className = 'fly-dot';
    dot.innerHTML = product.image ? `<img src="${esc(product.image)}" alt="">` : catArt(product.category, 'ico-art-sm');
    const startX = from.left + from.width / 2 - 23;
    const startY = from.top + from.height / 2 - 23;
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    dot.style.left = `${startX}px`;
    dot.style.top = `${startY}px`;
    document.body.appendChild(dot);
    const anim = dot.animate(
      [
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
        { transform: `translate3d(${dx * 0.55}px, ${Math.min(dy * 0.4, -40)}px, 0) scale(1.12)`, opacity: 0.95, offset: 0.45 },
        { transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.35)`, opacity: 0.2 },
      ],
      { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
    );
    anim.onfinish = () => { dot.remove(); bumpCart(); };
  }

  function launchConfetti() {
    if (prefersReducedMotion()) return;
    const wrap = document.createElement('div');
    wrap.className = 'confetti-wrap';
    const colors = ['#f6b500', '#0b5d66', '#1ea851', '#ff6b6b', '#4ecdc4'];
    for (let i = 0; i < 28; i++) {
      const p = document.createElement('i');
      p.className = 'confetti-piece';
      p.style.left = `${Math.random() * 100}%`;
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 180)}px`);
      p.style.setProperty('--rot', `${Math.round(360 + Math.random() * 540)}deg`);
      p.style.setProperty('--dur', `${(1.3 + Math.random() * 0.9).toFixed(2)}s`);
      p.style.animationDelay = `${(Math.random() * 0.25).toFixed(2)}s`;
      wrap.appendChild(p);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 2500);
  }

  function openProductDetail(id) {
    const p = productById(id);
    if (!p) return;
    const s = store.settings;
    const sub = s.subscription || { name: 'Club', discountPercent: 0 };
    const out = p.stock <= 0;
    const clubPrice = p.price * (1 - (sub.discountPercent || 0) / 100);
    const fullDesc = p.details ? p.details : p.description;
    const inCartQty = () => { const l = cart.find((i) => i.productId === p.id); return l ? l.qty : 0; };
    const waMsg = encodeURIComponent(`Hola, quiero consultar sobre: ${p.name} (${money(p.price)})`);
    const stockTxt = out
      ? '<span class="bad">Agotado</span>'
      : p.stock <= 5
        ? `<span class="warn">Últimas ${p.stock} unidades</span>`
        : `<span class="ok">${p.stock} disponibles</span>`;
    let qty = 1;

    const m = openModal(`<button class="modal-x" type="button" id="pdClose" aria-label="Cerrar">✕</button>
    <div class="pdetail">
      <div class="pdetail-pic" id="pdPic" ${p.image ? 'title="Clic para acercar"' : ''}>
        ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}"><span class="pdetail-tip" id="pdTip">${ico('zoomIn')} Acercar</span>` : catArt(p.category)}
      </div>
      <div class="pdetail-info">
        <div class="pdetail-kicker">
          <span>${esc(p.category)}</span>
          <span>·</span>
          ${stockTxt}
          ${p.featured ? `<span>·</span><span>${ico('star')} Destacado</span>` : ''}
        </div>
        <h2>${esc(p.name)}</h2>
        <div class="pdetail-price-row">
          <span class="price">${money(p.price)}</span>
          ${sub.discountPercent > 0 ? `<span class="pdetail-club">Con ${esc(sub.name)}: ${money(clubPrice)}</span>` : ''}
        </div>
        ${p.details && p.description ? `<p class="pdetail-lead">${esc(p.description)}</p>` : ''}
        <p class="pdetail-desc">${esc(fullDesc || 'Producto seleccionado para el cuidado y bienestar de tu mascota.')}</p>
        <div class="pdetail-note">${ico('truck')} <span>Envío ${money(s.deliveryFee)} (gratis desde ${money(s.freeShippingFrom)}) o recojo gratis en tienda.</span></div>
        <div class="pdetail-actions">
          ${out ? '' : `<div class="qty" aria-label="Cantidad">
            <button type="button" id="pdDec" aria-label="Quitar uno">−</button>
            <span id="pdQty">1</span>
            <button type="button" id="pdInc" aria-label="Agregar uno">+</button>
          </div>`}
          <button class="btn" type="button" id="pdAdd" ${out ? 'disabled' : ''}>${out ? 'Sin stock' : `${ico('cart')} Agregar al carrito`}</button>
        </div>
        <p class="pdetail-incart" id="pdInCart" ${inCartQty() ? '' : 'hidden'}>${inCartQty() ? `${ico('check')} Ya tienes ${inCartQty()} unidad(es) en tu carrito` : ''}</p>
        ${s.whatsapp ? `<a class="pdetail-wa-link" target="_blank" rel="noopener" href="https://wa.me/${esc(s.whatsapp)}?text=${waMsg}">${ico('whatsapp')} ¿Dudas sobre este producto? Consúltanos</a>` : ''}
      </div>
    </div>`, { wide: true, className: 'pdetail-modal' });

    const pic = m.querySelector('#pdPic');
    const picImg = pic ? pic.querySelector('img') : null;
    if (p.image && pic && picImg) {
      pic.onclick = (e) => {
        const z = pic.classList.toggle('zoomed');
        const tip = m.querySelector('#pdTip');
        if (z) {
          const r = pic.getBoundingClientRect();
          const x = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
          const y = Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100));
          picImg.style.transformOrigin = `${x}% ${y}%`;
          if (tip) tip.innerHTML = `${ico('zoomOut')} Alejar`;
        } else {
          picImg.style.transformOrigin = 'center center';
          if (tip) tip.innerHTML = `${ico('zoomIn')} Acercar`;
        }
      };
      pic.onmousemove = (e) => {
        if (!pic.classList.contains('zoomed')) return;
        const r = pic.getBoundingClientRect();
        const x = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
        const y = Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100));
        picImg.style.transformOrigin = `${x}% ${y}%`;
      };
    }

    const dec = m.querySelector('#pdDec');
    const inc = m.querySelector('#pdInc');
    const qtyEl = m.querySelector('#pdQty');
    const addBtn = m.querySelector('#pdAdd');
    const syncQtyUI = () => {
      if (qtyEl) qtyEl.textContent = qty;
      if (addBtn && !out) {
        addBtn.innerHTML = qty > 1
          ? `${ico('cart')} Agregar (${money(p.price * qty)})`
          : `${ico('cart')} Agregar al carrito`;
      }
    };
    if (dec && inc && qtyEl) {
      dec.onclick = () => { if (qty > 1) { qty--; syncQtyUI(); } };
      inc.onclick = () => { if (qty < p.stock) { qty++; syncQtyUI(); } else toast(`Solo hay ${p.stock} unidades en stock`, 'err'); };
    }
    const inCartEl = m.querySelector('#pdInCart');
    if (addBtn && !out) {
      addBtn.onclick = () => {
        if (addToCart(p.id, qty, pic || addBtn)) {
          addBtn.classList.add('added');
          addBtn.innerHTML = `${ico('check')} Agregado`;
          if (inCartEl) {
            const cnt = inCartQty();
            inCartEl.hidden = false;
            inCartEl.innerHTML = `${ico('check')} Ya tienes ${cnt} unidad(es) en tu carrito`;
          }
          setTimeout(() => { if (addBtn.isConnected) { addBtn.classList.remove('added'); syncQtyUI(); } }, 1100);
        }
      };
    }
    m.querySelector('#pdClose').onclick = closeModal;
  }

  // ---------- carrito ----------
  function addToCart(id, qty = 1, sourceEl = null) {
    const p = productById(id);
    if (!p) return false;
    const line = cart.find((i) => i.productId === id);
    const next = (line ? line.qty : 0) + qty;
    if (next > p.stock) {
      toast(`Solo quedan ${p.stock} unidades de este producto`, 'err');
      return false;
    }
    if (line) line.qty = next; else cart.push({ productId: id, qty });
    saveCart();
    updateCount();
    flyToCart(sourceEl, p);
    if (sourceEl && sourceEl.matches && sourceEl.matches('[data-add]')) {
      const old = sourceEl.innerHTML;
      sourceEl.classList.add('added');
      sourceEl.innerHTML = `${ico('check')} Agregado`;
      setTimeout(() => { if (sourceEl.isConnected) { sourceEl.classList.remove('added'); sourceEl.innerHTML = old; } }, 900);
    }
    toast(qty > 1 ? `Agregadas ${qty} unidades al carrito` : 'Agregado al carrito', 'ok');
    if ($('#drawer')) refreshCart();
    return true;
  }

  function updateCount() { $('#cartCount').textContent = cartCount(); }

  function closeCart() {
    $('#drawer')?.remove();
    $('#drawerBg')?.remove();
  }

  function openCart() {
    closeCart();
    const bg = document.createElement('div');
    bg.className = 'drawer-bg';
    bg.id = 'drawerBg';
    bg.addEventListener('click', closeCart);
    const d = document.createElement('aside');
    d.className = 'drawer';
    d.id = 'drawer';
    d.setAttribute('aria-label', 'Carrito de compras');
    $('#layer').append(bg, d);
    refreshCart();
  }

  async function refreshCart() {
    const d = $('#drawer');
    if (!d) return;
    // depura productos que ya no existen o se agotaron
    cart = cart.filter((i) => productById(i.productId));
    cart.forEach((i) => { const p = productById(i.productId); if (i.qty > p.stock) i.qty = p.stock; });
    cart = cart.filter((i) => i.qty > 0);
    saveCart();
    updateCount();

    if (!cart.length) {
      quote = null;
      d.innerHTML = `<header><h2>Tu carrito</h2><button class="btn ghost small" type="button" data-close>Cerrar</button></header>
        <div class="items"><div class="empty" style="margin-top:1rem">Tu carrito está vacío. Elige algo rico o útil para tu mascota.</div></div>`;
      d.querySelector('[data-close]').onclick = closeCart;
      return;
    }

    let err = '';
    try {
      quote = await api('/api/cart/quote', { items: cart, memberCode, deliveryMethod: 'delivery' });
    } catch (e) {
      err = e.message;
      if (memberCode) { memberCode = ''; sessionStorage.removeItem('memberCode'); }
      try { quote = await api('/api/cart/quote', { items: cart, deliveryMethod: 'delivery' }); } catch { quote = null; }
    }
    if (!$('#drawer')) return;

    const itemsHtml = cart
      .map((i) => {
        const p = productById(i.productId);
        return `<div class="line-item">
          <div class="thumb">${p.image ? `<img src="${esc(p.image)}" alt="">` : catArt(p.category, 'ico-art-sm')}</div>
          <div><div class="nm">${esc(p.name)}</div>
            <div class="qty"><button type="button" data-dec="${p.id}" aria-label="Quitar uno">−</button><span>${i.qty}</span><button type="button" data-inc="${p.id}" aria-label="Agregar uno">+</button></div></div>
          <div style="text-align:right"><b>${money(p.price * i.qty)}</b><br><button class="btn ghost small" style="margin-top:.3rem;padding:.1rem .6rem" type="button" data-del="${p.id}">Quitar</button></div>
        </div>`;
      })
      .join('');

    const t = quote;
    const freeFrom = Number(store.settings.freeShippingFrom) || 0;
    const afterDiscount = t ? Math.max(0, t.subtotal - (t.discount || 0)) : 0;
    const missingFree = Math.max(0, freeFrom - afterDiscount);
    const shipPct = freeFrom > 0 ? Math.min(100, Math.round((afterDiscount / freeFrom) * 100)) : 100;
    d.innerHTML = `<header><h2>Tu carrito</h2><button class="btn ghost small" type="button" data-close>Cerrar</button></header>
      <div class="items">${itemsHtml}</div>
      <footer>
        ${err ? `<div class="error-box">${esc(err)}</div>` : ''}
        ${t && freeFrom > 0 ? `<div class="ship-meter">
          <span>${missingFree > 0 ? `${ico('truck')} Te faltan <b>${money(missingFree)}</b> para tener <b>envío gratis</b>` : `${ico('check')} <b>¡Ya tienes envío gratis a domicilio!</b>`}</span>
          <div class="bar"><i style="width:${shipPct}%"></i></div>
        </div>` : ''}
        <div class="member-line"><input id="memberInput" placeholder="Código de socio (opcional)" value="${esc(memberCode)}" aria-label="Código de socio"><button class="btn ghost small" type="button" id="applyMember">Aplicar</button></div>
        ${t ? `<div class="totals">
          <div><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
          ${t.discount ? `<div style="color:var(--ok)"><span>Descuento de socio${t.memberName ? ' (' + esc(t.memberName) + ')' : ''}</span><span>− ${money(t.discount)}</span></div>` : ''}
          <div><span>Envío</span><span>${t.shipping ? money(t.shipping) : 'Gratis'}</span></div>
          <div class="grand"><span>Total</span><span>${money(t.total)}</span></div></div>
          <p class="hint" style="margin-bottom:.6rem">El envío puede ser S/ 0 si eliges recojo en tienda al pagar.</p>
          <button class="btn gold block" type="button" id="goCheckout">Continuar con el pago</button>` : ''}
      </footer>`;
    d.querySelector('[data-close]').onclick = closeCart;
    d.querySelector('#applyMember').onclick = () => {
      memberCode = $('#memberInput').value.trim().toUpperCase();
      if (memberCode) sessionStorage.setItem('memberCode', memberCode); else sessionStorage.removeItem('memberCode');
      refreshCart();
    };
    const go = d.querySelector('#goCheckout');
    if (go) go.onclick = openCheckout;
  }

  document.addEventListener('click', (e) => {
    const d = $('#drawer');
    if (!d || !d.contains(e.target)) return;
    const inc = e.target.closest('[data-inc]');
    const dec = e.target.closest('[data-dec]');
    const del = e.target.closest('[data-del]');
    if (inc) {
      const id = Number(inc.dataset.inc);
      const line = cart.find((i) => i.productId === id);
      const p = productById(id);
      if (line.qty + 1 > p.stock) return toast(`Solo quedan ${p.stock} unidades`, 'err');
      line.qty++;
    } else if (dec) {
      const id = Number(dec.dataset.dec);
      const line = cart.find((i) => i.productId === id);
      line.qty--;
      if (line.qty <= 0) cart = cart.filter((i) => i.productId !== id);
    } else if (del) {
      cart = cart.filter((i) => i.productId !== Number(del.dataset.del));
    } else return;
    saveCart();
    refreshCart();
  });
  $('#cartBtn').addEventListener('click', openCart);

  // ---------- pago (simulado) ----------
  function payFields() {
    return `<div class="notice" style="margin-bottom:.8rem">Modo de prueba: no se cobra nada. Usa la tarjeta 4111 1111 1111 1111, cualquier fecha futura y CVV 123.</div>
      <div class="choice">
        <label><input type="radio" name="method" value="card" checked> Tarjeta</label>
        <label><input type="radio" name="method" value="yape"> Yape / Plin</label>
      </div>
      <div id="cardBox">
        <div class="field"><label for="cNum">Número de tarjeta</label><input id="cNum" inputmode="numeric" autocomplete="off" placeholder="4111 1111 1111 1111" maxlength="23"></div>
        <div class="field"><label for="cName">Nombre en la tarjeta</label><input id="cName" autocomplete="off" maxlength="60"></div>
        <div class="row">
          <div class="field"><label for="cExp">Vencimiento (MM/AA)</label><input id="cExp" inputmode="numeric" autocomplete="off" placeholder="12/30" maxlength="5"></div>
          <div class="field"><label for="cCvv">CVV</label><input id="cCvv" inputmode="numeric" autocomplete="off" placeholder="123" maxlength="4"></div>
        </div>
      </div>
      <p class="hint" id="yapeBox" hidden>Con Yape/Plin el pago simulado se aprueba al instante.</p>`;
  }

  function bindPayFields(root) {
    const num = root.querySelector('#cNum');
    num.addEventListener('input', () => {
      const d = num.value.replace(/\D/g, '').slice(0, 19);
      num.value = d.replace(/(.{4})/g, '$1 ').trim();
    });
    const exp = root.querySelector('#cExp');
    exp.addEventListener('input', () => {
      const d = exp.value.replace(/\D/g, '').slice(0, 4);
      exp.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d;
    });
    root.querySelectorAll('[name=method]').forEach((r) =>
      r.addEventListener('change', () => {
        const yape = root.querySelector('[name=method]:checked').value === 'yape';
        root.querySelector('#cardBox').hidden = yape;
        root.querySelector('#yapeBox').hidden = !yape;
      })
    );
  }

  function readPayment(root) {
    const method = root.querySelector('[name=method]:checked').value;
    return {
      method,
      card: { number: root.querySelector('#cNum').value, name: root.querySelector('#cName').value, exp: root.querySelector('#cExp').value, cvv: root.querySelector('#cCvv').value },
    };
  }

  function openCheckout() {
    if (!cart.length) return;
    closeCart();
    const m = openModal(`<h2>Datos y pago</h2>
      <form id="coForm" novalidate>
        <div class="choice">
          <label><input type="radio" name="delivery" value="delivery" checked> Envío a domicilio</label>
          <label><input type="radio" name="delivery" value="pickup"> Recojo en tienda</label>
        </div>
        <div class="row">
          <div class="field"><label for="coName">Nombre completo</label><input id="coName" autocomplete="name" maxlength="80" required></div>
          <div class="field"><label for="coPhone">Teléfono / WhatsApp</label><input id="coPhone" autocomplete="tel" maxlength="20" required></div>
        </div>
        <div class="field"><label for="coEmail">Correo</label><input id="coEmail" type="email" autocomplete="email" maxlength="120" required></div>
        <div class="field" id="addrField"><label for="coAddr">Dirección de entrega</label><input id="coAddr" autocomplete="street-address" maxlength="200"></div>
        <div class="field"><label for="coNotes">Indicaciones (opcional)</label><input id="coNotes" maxlength="300" placeholder="Referencia, horario preferido…"></div>
        <div class="totals" id="coTotals"></div>
        ${payFields()}
        <div id="coError"></div>
        <div class="modal-actions">
          <button class="btn ghost" type="button" id="coCancel">Volver al carrito</button>
          <button class="btn gold" type="submit" id="coPay">Pagar</button>
        </div>
      </form>`);
    bindPayFields(m);

    const refreshTotals = async () => {
      const delivery = m.querySelector('[name=delivery]:checked').value;
      m.querySelector('#addrField').hidden = delivery === 'pickup';
      try {
        const q = await api('/api/cart/quote', { items: cart, memberCode, deliveryMethod: delivery });
        quote = q;
        m.querySelector('#coTotals').innerHTML = `
          <div><span>Subtotal</span><span>${money(q.subtotal)}</span></div>
          ${q.discount ? `<div style="color:var(--ok)"><span>Descuento de socio</span><span>− ${money(q.discount)}</span></div>` : ''}
          <div><span>Envío</span><span>${q.shipping ? money(q.shipping) : 'Gratis'}</span></div>
          <div class="grand"><span>Total a pagar</span><span>${money(q.total)}</span></div>`;
        m.querySelector('#coPay').textContent = `Pagar ${money(q.total)}`;
      } catch (e) {
        m.querySelector('#coError').innerHTML = `<div class="error-box">${esc(e.message)}</div>`;
      }
    };
    m.querySelectorAll('[name=delivery]').forEach((r) => r.addEventListener('change', refreshTotals));
    refreshTotals();

    m.querySelector('#coCancel').onclick = () => { closeModal(); openCart(); };
    m.querySelector('#coForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = m.querySelector('#coPay');
      btn.disabled = true;
      const old = btn.textContent;
      btn.textContent = 'Procesando…';
      m.querySelector('#coError').innerHTML = '';
      try {
        const r = await api('/api/orders', {
          items: cart,
          memberCode,
          deliveryMethod: m.querySelector('[name=delivery]:checked').value,
          customer: {
            name: m.querySelector('#coName').value,
            phone: m.querySelector('#coPhone').value,
            email: m.querySelector('#coEmail').value,
            address: m.querySelector('#coAddr').value,
            notes: m.querySelector('#coNotes').value,
          },
          payment: readPayment(m),
        });
        cart = [];
        saveCart();
        updateCount();
        await loadStore();
        m.innerHTML = `<div class="success"><div class="big">${ico('party', 'ico-xl')}</div><h2>¡Pago recibido!</h2>
          <p>Tu código de pedido es</p><div class="code">${esc(r.code)}</div>
          <p>${r.deliveryMethod === 'pickup' ? 'Te avisaremos por WhatsApp cuando esté listo para recoger.' : 'Te contactaremos por WhatsApp para coordinar la entrega.'}</p>
          <div class="modal-actions" style="justify-content:center"><button class="btn" type="button" id="okBtn">Seguir comprando</button></div></div>`;
        launchConfetti();
        m.querySelector('#okBtn').onclick = closeModal;
      } catch (err) {
        m.querySelector('#coError').innerHTML = `<div class="error-box">${esc(err.message)}</div>`;
        btn.disabled = false;
        btn.textContent = old;
      }
    });
  }

  // ---------- club ----------
  $('#joinBtn').addEventListener('click', () => {
    const sub = store.settings.subscription;
    const m = openModal(`<h2>Suscribirme al ${esc(sub.name)}</h2>
      <p class="hint" style="margin-bottom:.8rem">${money(sub.price)} por ${sub.durationDays} días. Si ya eres socio, con el mismo correo se renueva tu membresía.</p>
      <form id="joinForm" novalidate>
        <div class="row">
          <div class="field"><label for="jName">Nombre completo</label><input id="jName" autocomplete="name" maxlength="80"></div>
          <div class="field"><label for="jPet">Nombre de tu mascota</label><input id="jPet" maxlength="40"></div>
        </div>
        <div class="row">
          <div class="field"><label for="jEmail">Correo</label><input id="jEmail" type="email" autocomplete="email" maxlength="120"></div>
          <div class="field"><label for="jPhone">Teléfono / WhatsApp</label><input id="jPhone" autocomplete="tel" maxlength="20"></div>
        </div>
        ${payFields()}
        <div id="jError"></div>
        <div class="modal-actions">
          <button class="btn ghost" type="button" id="jCancel">Cancelar</button>
          <button class="btn gold" type="submit" id="jPay">Pagar ${money(sub.price)}</button>
        </div>
      </form>`);
    bindPayFields(m);
    m.querySelector('#jCancel').onclick = closeModal;
    m.querySelector('#joinForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = m.querySelector('#jPay');
      btn.disabled = true;
      const old = btn.textContent;
      btn.textContent = 'Procesando…';
      m.querySelector('#jError').innerHTML = '';
      try {
        const r = await api('/api/subscribe', {
          name: m.querySelector('#jName').value,
          petName: m.querySelector('#jPet').value,
          email: m.querySelector('#jEmail').value,
          phone: m.querySelector('#jPhone').value,
          payment: readPayment(m),
        });
        memberCode = r.code;
        sessionStorage.setItem('memberCode', r.code);
        m.innerHTML = `<div class="success"><div class="big">${ico('pets', 'ico-xl')}</div><h2>${r.renewed ? '¡Membresía renovada!' : '¡Ya eres socio!'}</h2>
          <p>Tu código de socio es</p><div class="code">${esc(r.code)}</div>
          <p>Guárdalo: lo usas en el carrito para tu descuento y, con tu correo, para consultar tu membresía. Estás participando en el sorteo hasta el <b>${esc(fmtDate(r.expiresAt))}</b>.</p>
          <div class="modal-actions" style="justify-content:center"><button class="btn" type="button" id="okBtn">Entendido</button></div></div>`;
        launchConfetti();
        m.querySelector('#okBtn').onclick = closeModal;
      } catch (err) {
        m.querySelector('#jError').innerHTML = `<div class="error-box">${esc(err.message)}</div>`;
        btn.disabled = false;
        btn.textContent = old;
      }
    });
  });

  $('#memberBtn').addEventListener('click', () => {
    const m = openModal(`<h2>Consultar mi membresía</h2>
      <form id="mForm" novalidate>
        <div class="field"><label for="mEmail">Correo con el que te suscribiste</label><input id="mEmail" type="email" autocomplete="email"></div>
        <div class="field"><label for="mCode">Código de socio</label><input id="mCode" placeholder="SOCIO-XXXXXX" style="text-transform:uppercase"></div>
        <div id="mResult"></div>
        <div class="modal-actions"><button class="btn ghost" type="button" id="mClose">Cerrar</button><button class="btn" type="submit">Consultar</button></div>
      </form>`);
    m.querySelector('#mClose').onclick = closeModal;
    m.querySelector('#mForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const out = m.querySelector('#mResult');
      try {
        const r = await api('/api/member', { email: m.querySelector('#mEmail').value, code: m.querySelector('#mCode').value });
        out.innerHTML = r.active
          ? `<div class="notice" style="background:#e6f6ec;border-color:#a9dcbc;color:#14562f"><b>${esc(r.name)}</b>${r.petName ? ' y ' + esc(r.petName) : ''}: tu membresía está activa hasta el ${esc(fmtDate(r.expiresAt))} (${r.daysLeft} días). Premios ganados: ${r.wins}.</div>`
          : `<div class="error-box">Tu membresía venció el ${esc(fmtDate(r.expiresAt))}. Renuévala con "Suscribirme al Club" usando el mismo correo.</div>`;
        memberCode = m.querySelector('#mCode').value.trim().toUpperCase();
        if (r.active) sessionStorage.setItem('memberCode', memberCode);
      } catch (err) {
        out.innerHTML = `<div class="error-box">${esc(err.message)}</div>`;
      }
    });
  });

  // ---------- carga inicial ----------
  async function loadStore() {
    store = await api('/api/store');
    renderPage();
    renderPills();
    renderGrid();
  }

  window.VetStore = { reload: () => loadStore().then(updateCount).catch(() => {}) };

  loadStore()
    .then(updateCount)
    .catch(() => {
      $('#grid').innerHTML = '<div class="empty" style="grid-column:1/-1">No pudimos cargar los productos. Recarga la página; si sigue igual, usa Chrome o Edge.</div>';
    });
})();
