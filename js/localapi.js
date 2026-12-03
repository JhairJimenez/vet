/* Datos y reglas del negocio, 100% en el navegador (sin servidor).
   Todo se guarda en localStorage de ESTE navegador. Expone LocalAPI.request(método, ruta, cuerpo),
   que imita una API: la tienda y el panel la usan igual que si hubiera un servidor. */
(() => {
  'use strict';
  const KEY = 'vet_db_v1';
  const ADMIN_FLAG = 'vet_admin_session';

  // ---------- utilidades ----------
  class HttpError extends Error {
    constructor(status, message) { super(message); this.status = status; }
  }
  const bad = (m) => new HttpError(400, m);
  const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const str = (v, { max = 200, min = 0, field = 'Campo' } = {}) => {
    const s = v == null ? '' : String(v).trim();
    if (s.length < min) throw bad(`${field} es obligatorio`);
    if (s.length > max) throw bad(`${field} es demasiado largo (máx. ${max} caracteres)`);
    return s;
  };
  const num = (v, { min = 0, max = 1e9, field = 'Número', int = false } = {}) => {
    const n = Number(v);
    if (!Number.isFinite(n)) throw bad(`${field} no es un número válido`);
    if (int && !Number.isInteger(n)) throw bad(`${field} debe ser un número entero`);
    if (n < min || n > max) throw bad(`${field} debe estar entre ${min} y ${max}`);
    return n;
  };
  const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
  const phoneOk = (p) => /^[0-9+\s()-]{6,20}$/.test(p);
  const pad = (n, len = 4) => String(n).padStart(len, '0');
  const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const addDays = (date, days) => { const d = new Date(date); d.setDate(d.getDate() + days); return d; };

  // Entero aleatorio uniforme en [0, n) con el generador criptográfico del navegador.
  function rnd(n) {
    const limit = Math.floor(0x100000000 / n) * n;
    const a = new Uint32Array(1);
    do crypto.getRandomValues(a); while (a[0] >= limit);
    return a[0] % n;
  }
  const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const code = (prefix, len = 6) => { let s = ''; for (let i = 0; i < len; i++) s += ALPHABET[rnd(ALPHABET.length)]; return prefix + s; };
  const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

  // ---------- datos iniciales ----------
  const DEFAULT_SETTINGS = {
    storeName: 'Veterinaria Patitas Felices',
    tagline: 'Todo lo que tu mejor amigo necesita, en un solo lugar.',
    whatsapp: '51999999999',
    phone: '(01) 555-0123',
    email: 'hola@patitasfelices.pe',
    address: 'Av. Principal 123, Lima',
    hours: 'Lun–Sáb 9:00 a.m. – 7:00 p.m.',
    deliveryFee: 5,
    freeShippingFrom: 100,
    lowStockAlert: 5,
    subscription: {
      name: 'Club Patitas',
      price: 19.9,
      durationDays: 30,
      discountPercent: 5,
      benefits: ['Participas en el sorteo mensual de premios', '5% de descuento en todos los productos de la tienda', 'Entérate primero de promociones y campañas'],
    },
    prize: {
      title: 'Baño + corte + bolsa de alimento premium',
      description: 'El ganador del mes se lleva un servicio de baño y corte para su mascota y una bolsa de alimento de 7 kg.',
    },
  };

  const SAMPLE_PRODUCTS = [
    ['Alimento premium perro adulto 7 kg', 'Fórmula balanceada con pollo y arroz para perros adultos de todas las razas.', 'Alimento', 129.9, 18, true],
    ['Alimento gatos esterilizados 3 kg', 'Control de peso y cuidado urinario para gatos esterilizados.', 'Alimento', 84.5, 12, true],
    ['Snacks dentales para perro (x12)', 'Ayudan a reducir el sarro y refrescan el aliento.', 'Alimento', 24.9, 40, false],
    ['Shampoo hipoalergénico 500 ml', 'Suave con la piel sensible, aroma a avena y miel.', 'Higiene', 29.9, 25, false],
    ['Antipulgas en pipeta (perro mediano)', 'Protección por 30 días contra pulgas y garrapatas.', 'Salud', 39.9, 30, true],
    ['Desparasitante masticable', 'Tableta masticable con sabor a carne, fácil de dar.', 'Salud', 22.0, 3, false],
    ['Collar ajustable con placa', 'Nylon resistente, con hebilla de seguridad y espacio para grabado.', 'Accesorios', 18.5, 35, false],
    ['Correa retráctil 5 m', 'Mango ergonómico y freno de seguridad, hasta 25 kg.', 'Accesorios', 45.0, 14, false],
    ['Cama acolchada mediana', 'Relleno suave y base antideslizante, lavable.', 'Camas', 89.0, 8, true],
    ['Pelota de goma resistente', 'Rebota y flota; ideal para jugar al aire libre.', 'Juguetes', 12.9, 50, false],
    ['Rascador torre para gatos', 'Dos niveles con sisal natural y juguete colgante.', 'Juguetes', 119.0, 6, false],
    ['Arena sanitaria aglomerante 10 kg', 'Control de olores y fácil limpieza.', 'Higiene', 36.5, 20, false],
  ];

  const empty = () => ({ counters: {}, settings: {}, catalogVersion: 0, publicWinners: [], admin: { username: 'admin', salt: null, hash: null }, products: [], orders: [], subscribers: [], draws: [] });

  function seedAll(d) {
    const initial = typeof window !== 'undefined' && window.VET_INITIAL_CATALOG;
    if (initial && Array.isArray(initial.products) && initial.settings) {
      d.settings = JSON.parse(JSON.stringify(initial.settings));
      d.products = JSON.parse(JSON.stringify(initial.products));
      d.publicWinners = Array.isArray(initial.winners) ? JSON.parse(JSON.stringify(initial.winners)) : [];
      d.counters.product = d.products.reduce((m, p) => Math.max(m, Number(p.id) || 0), 0);
      d.catalogVersion = Number(initial.version) || 1;
      return;
    }
    d.settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    for (const [name, description, category, price, stock, featured] of SAMPLE_PRODUCTS) {
      d.counters.product = (d.counters.product || 0) + 1;
      d.products.push({ id: d.counters.product, name, description, category, price, stock, image: '', active: true, featured, createdAt: new Date().toISOString() });
    }
    d.catalogVersion = 1;
  }

  // ---------- almacenamiento ----------
  let data = null;

  function load() {
    let d = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        try { d = JSON.parse(raw); } catch {
          // Datos dañados: se guarda una copia aparte antes de empezar de cero, para no perder nada.
          localStorage.setItem(KEY + '_dañado_' + Date.now(), raw);
        }
      }
    } catch { /* localStorage no disponible */ }
    if (!d) { d = empty(); seedAll(d); }
    const base = empty();
    for (const k of Object.keys(base)) if (!(k in d)) d[k] = base[k];

    const initial = typeof window !== 'undefined' && window.VET_INITIAL_CATALOG;
    const initVer = initial ? Number(initial.version) || 0 : 0;
    const curVer = Number(d.catalogVersion) || 0;
    if (initial && initVer > 1 && initVer !== curVer) {
      if (initial.settings) d.settings = JSON.parse(JSON.stringify(initial.settings));
      if (Array.isArray(initial.products)) {
        d.products = JSON.parse(JSON.stringify(initial.products));
        d.counters.product = d.products.reduce((m, p) => Math.max(m, Number(p.id) || 0), d.counters.product || 0);
      }
      if (Array.isArray(initial.winners)) {
        d.publicWinners = JSON.parse(JSON.stringify(initial.winners));
      }
      d.catalogVersion = initVer;
      try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* ignorar */ }
    }
    return d;
  }
  const refresh = () => { data = load(); return data; }; // relee siempre: varias pestañas comparten los mismos datos

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      refresh(); // descarta el cambio que no cupo
      throw new HttpError(507, 'No hay espacio en el navegador para guardar. Usa imágenes más pequeñas o elimina productos que ya no vendes (descarga un respaldo antes).');
    }
  }
  const nextId = (name) => { data.counters[name] = (data.counters[name] || 0) + 1; return data.counters[name]; };

  // ---------- contraseña del administrador ----------
  // Aviso: sin servidor esto es una barrera básica, no seguridad real; úsalo en un equipo de confianza.
  async function hashPw(pw, salt) {
    if (!crypto.subtle) throw new HttpError(500, 'Tu navegador no permite cambiar la contraseña desde un archivo local. Abre el sistema con Chrome o Edge.');
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 120000, hash: 'SHA-256' }, key, 256);
    return hex(bits);
  }
  async function checkPw(pw) {
    const a = data.admin;
    if (!a.hash) return pw === 'admin123'; // clave inicial hasta que la cambies
    return (await hashPw(pw, a.salt)) === a.hash;
  }
  const isAdmin = () => sessionStorage.getItem(ADMIN_FLAG) === '1';

  // ---------- reglas de negocio ----------
  const isActive = (s) => s.status !== 'cancelled' && new Date(s.expiresAt) > new Date();
  const findMemberByCode = (c) => {
    const k = String(c || '').trim().toUpperCase();
    return k ? data.subscribers.find((s) => s.code === k) || null : null;
  };

  function priceCart(items, memberCode, deliveryMethod = 'delivery') {
    if (!Array.isArray(items) || !items.length) throw bad('Tu carrito está vacío');
    if (items.length > 50) throw bad('El carrito tiene demasiados productos');
    const merged = new Map();
    for (const it of items) {
      const id = Number(it && it.productId);
      const qty = Number(it && it.qty);
      if (!Number.isInteger(id) || !Number.isInteger(qty) || qty < 1 || qty > 99) throw bad('Producto o cantidad inválidos');
      merged.set(id, (merged.get(id) || 0) + qty);
    }
    const lines = [];
    for (const [id, qty] of merged) {
      const p = data.products.find((x) => x.id === id && x.active);
      if (!p) throw bad('Uno de los productos de tu carrito ya no está disponible');
      if (p.stock < qty) throw bad(`Stock insuficiente de "${p.name}" (quedan ${p.stock})`);
      lines.push({ productId: id, name: p.name, price: p.price, qty, total: round2(p.price * qty) });
    }
    const { settings } = data;
    const subtotal = round2(lines.reduce((a, l) => a + l.total, 0));
    let member = null;
    let discount = 0;
    if (memberCode) {
      const m = findMemberByCode(memberCode);
      member = m && isActive(m) ? m : null;
      if (!member) throw bad('El código de socio no es válido o su membresía está vencida');
      discount = round2((subtotal * settings.subscription.discountPercent) / 100);
    }
    const after = round2(subtotal - discount);
    const shipping = deliveryMethod === 'pickup' ? 0 : after >= settings.freeShippingFrom ? 0 : settings.deliveryFee;
    return { lines, subtotal, discount, shipping, total: round2(after + shipping), member };
  }

  // ---------- pago SIMULADO ----------
  // Para una pasarela real habría que usar un servidor; aquí solo se valida el formato y se aprueba.
  // Nunca se guarda el número completo de la tarjeta: solo la marca y los 4 últimos dígitos.
  function luhn(n) {
    let sum = 0, dbl = false;
    for (let i = n.length - 1; i >= 0; i--) { let d = Number(n[i]); if (dbl) { d *= 2; if (d > 9) d -= 9; } sum += d; dbl = !dbl; }
    return sum % 10 === 0;
  }
  const brand = (n) => (/^4/.test(n) ? 'Visa' : /^(5[1-5]|2[2-7])/.test(n) ? 'Mastercard' : /^3[47]/.test(n) ? 'Amex' : 'Tarjeta');
  const ref = (p) => p + '-' + hex(crypto.getRandomValues(new Uint8Array(5))).toUpperCase();

  async function charge({ amount, method, card }) {
    if (!(amount > 0)) throw bad('Monto de pago inválido');
    await new Promise((r) => setTimeout(r, 350));
    if (method === 'yape') return { reference: ref('SIM-YAPE'), method: 'Yape/Plin (simulado)' };
    if (method !== 'card') throw bad('Elige un método de pago válido');
    const number = String((card && card.number) || '').replace(/\D/g, '');
    if (number.length < 13 || number.length > 19 || !luhn(number)) throw bad('El número de tarjeta no es válido');
    const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(String((card && card.exp) || '').trim());
    if (!m) throw bad('La fecha de vencimiento debe tener el formato MM/AA');
    const month = Number(m[1]);
    const year = 2000 + Number(m[2]);
    if (month < 1 || month > 12) throw bad('El mes de vencimiento no es válido');
    const now = new Date();
    if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) throw bad('La tarjeta está vencida');
    if (!/^\d{3,4}$/.test(String((card && card.cvv) || ''))) throw bad('El código de seguridad (CVV) no es válido');
    if (String((card && card.name) || '').trim().length < 2) throw bad('Escribe el nombre que aparece en la tarjeta');
    if (number === '4000000000000002') throw new HttpError(402, 'Pago rechazado por el banco (tarjeta de prueba)');
    return { reference: ref('SIM'), method: `${brand(number)} •••• ${number.slice(-4)}` };
  }

  // ---------- tienda pública ----------
  const publicProduct = (p) => ({ id: p.id, name: p.name, description: p.description, details: p.details || '', category: p.category, price: p.price, stock: p.stock, image: p.image, featured: p.featured });
  const maskName = (full) => { const p = String(full).trim().split(/\s+/); return p[0] + (p[1] ? ` ${p[1][0].toUpperCase()}.` : ''); };
  const publicWinners = (draws) => draws.slice().sort((a, b) => b.drawnAt.localeCompare(a.drawnAt)).slice(0, 6)
    .map((d) => ({ month: d.month, prize: d.prizeTitle, winner: maskName(d.winner.name) + (d.winner.petName ? ` y ${d.winner.petName}` : '') }));

  function getStore() {
    const { settings, products, draws, publicWinners: cachedWinners } = data;
    const list = products.filter((p) => p.active).map(publicProduct);
    const categories = [...new Set(list.map((p) => p.category))].sort((a, b) => a.localeCompare(b, 'es'));
    const winners = draws.length
      ? publicWinners(draws)
      : (Array.isArray(cachedWinners) && cachedWinners.length ? cachedWinners : ((typeof window !== 'undefined' && window.VET_INITIAL_CATALOG && window.VET_INITIAL_CATALOG.winners) || []));
    const { storeName, tagline, whatsapp, phone, email, address, hours, deliveryFee, freeShippingFrom, subscription, prize } = settings;
    return { settings: { storeName, tagline, whatsapp, phone, email, address, hours, deliveryFee, freeShippingFrom, subscription, prize }, categories, products: list, winners };
  }

  function quote(b) {
    const q = priceCart(b.items, b.memberCode, b.deliveryMethod);
    return { lines: q.lines, subtotal: q.subtotal, discount: q.discount, shipping: q.shipping, total: q.total, memberOk: !!q.member, memberName: q.member ? q.member.name.split(/\s+/)[0] : null };
  }

  async function createOrder(b) {
    const c = b.customer || {};
    const deliveryMethod = b.deliveryMethod === 'pickup' ? 'pickup' : 'delivery';
    const customer = {
      name: str(c.name, { min: 2, max: 80, field: 'El nombre' }),
      phone: str(c.phone, { min: 6, max: 20, field: 'El teléfono' }),
      email: str(c.email, { min: 5, max: 120, field: 'El correo' }).toLowerCase(),
      address: str(c.address, { max: 200 }),
      notes: str(c.notes, { max: 300 }),
    };
    if (!phoneOk(customer.phone)) throw bad('El teléfono no es válido');
    if (!emailOk(customer.email)) throw bad('El correo no es válido');
    if (deliveryMethod === 'delivery' && customer.address.length < 5) throw bad('Escribe la dirección de entrega');

    const pre = priceCart(b.items, b.memberCode, deliveryMethod);
    const pay = await charge({ amount: pre.total, method: b.payment && b.payment.method, card: b.payment && b.payment.card });

    refresh(); // otra pestaña pudo cambiar el stock mientras se procesaba el pago
    let q;
    try { q = priceCart(b.items, b.memberCode, deliveryMethod); } catch (e) { throw bad(e.message + ' Tu pago se anuló, no se hizo ningún cobro.'); }
    for (const l of q.lines) data.products.find((x) => x.id === l.productId).stock -= l.qty;

    const id = nextId('order');
    const now = new Date().toISOString();
    const order = {
      id, code: `PED-${pad(id)}`, createdAt: now, status: 'pagado', customer, deliveryMethod, items: q.lines,
      subtotal: q.subtotal, discount: q.discount, shipping: q.shipping, total: q.total,
      memberCode: q.member ? q.member.code : null, payment: pay, history: [{ status: 'pagado', at: now }],
    };
    data.orders.push(order);
    persist();
    return { code: order.code, total: order.total, deliveryMethod };
  }

  async function subscribe(b) {
    const name = str(b.name, { min: 2, max: 80, field: 'El nombre' });
    const email = str(b.email, { min: 5, max: 120, field: 'El correo' }).toLowerCase();
    const phone = str(b.phone, { min: 6, max: 20, field: 'El teléfono' });
    const petName = str(b.petName, { max: 40 });
    if (!emailOk(email)) throw bad('El correo no es válido');
    if (!phoneOk(phone)) throw bad('El teléfono no es válido');
    const price = data.settings.subscription.price;
    const pay = await charge({ amount: price, method: b.payment && b.payment.method, card: b.payment && b.payment.card });

    refresh();
    const plan = data.settings.subscription;
    const now = new Date();
    let sub = data.subscribers.find((s) => s.email === email);
    let renewed = false;
    if (sub) {
      const base = isActive(sub) ? new Date(sub.expiresAt) : now;
      sub.expiresAt = addDays(base, plan.durationDays).toISOString();
      sub.status = 'active';
      sub.name = name;
      sub.phone = phone;
      if (petName) sub.petName = petName;
      renewed = true;
    } else {
      let c;
      do c = code('SOCIO-'); while (data.subscribers.some((s) => s.code === c));
      sub = { id: nextId('subscriber'), code: c, name, email, phone, petName, status: 'active', createdAt: now.toISOString(), expiresAt: addDays(now, plan.durationDays).toISOString(), payments: [] };
      data.subscribers.push(sub);
    }
    sub.payments.push({ at: now.toISOString(), amount: round2(plan.price), method: pay.method, reference: pay.reference });
    persist();
    return { code: sub.code, expiresAt: sub.expiresAt, renewed, plan: plan.name };
  }

  function memberLookup(b) {
    const email = String(b.email || '').trim().toLowerCase();
    const sub = findMemberByCode(b.code);
    if (!sub || sub.email !== email) throw new HttpError(404, 'No encontramos una membresía con esos datos');
    const active = isActive(sub);
    return {
      name: sub.name, petName: sub.petName, active, expiresAt: sub.expiresAt,
      daysLeft: active ? Math.ceil((new Date(sub.expiresAt) - new Date()) / 86400000) : 0,
      wins: data.draws.filter((d) => d.winner.subscriberId === sub.id).length,
    };
  }

  // ---------- administración ----------
  async function login(b) {
    const user = String(b.username || '').trim().toLowerCase();
    if (user !== data.admin.username || !(await checkPw(String(b.password || '')))) throw new HttpError(401, 'Usuario o contraseña incorrectos');
    sessionStorage.setItem(ADMIN_FLAG, '1');
    return { username: data.admin.username, mustChange: !data.admin.hash };
  }

  async function changePassword(b) {
    if (!(await checkPw(String(b.current || '')))) throw bad('La contraseña actual no es correcta');
    const pw = String(b.next || '');
    if (pw.length < 8) throw bad('La nueva contraseña debe tener al menos 8 caracteres');
    if (pw === 'admin123') throw bad('Elige una contraseña distinta a la inicial');
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    data.admin.salt = salt;
    data.admin.hash = await hashPw(pw, salt);
    persist();
  }

  function dashboard() {
    const { orders, subscribers, products, draws, settings } = data;
    const now = new Date();
    const valid = orders.filter((o) => o.status !== 'cancelado');
    const inMonth = (iso, key) => monthKey(new Date(iso)) === key;
    const subPayments = subscribers.flatMap((s) => s.payments.map((p) => ({ at: p.at, amount: p.amount })));
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = monthKey(d);
      months.push({
        key, label: d.toLocaleDateString('es-PE', { month: 'short' }).replace('.', ''),
        store: round2(valid.filter((o) => inMonth(o.createdAt, key)).reduce((a, o) => a + o.total, 0)),
        club: round2(subPayments.filter((p) => inMonth(p.at, key)).reduce((a, p) => a + p.amount, 0)),
      });
    }
    const active = subscribers.filter(isActive);
    const in7 = addDays(now, 7);
    return {
      salesMonth: months[5].store, clubMonth: months[5].club,
      ordersToday: valid.filter((o) => new Date(o.createdAt).toDateString() === now.toDateString()).length,
      pendingOrders: orders.filter((o) => o.status === 'pagado').length,
      activeSubscribers: active.length, expiringSoon: active.filter((s) => new Date(s.expiresAt) <= in7).length,
      lowStock: products.filter((p) => p.active && p.stock <= settings.lowStockAlert).sort((a, b) => a.stock - b.stock).map((p) => ({ id: p.id, name: p.name, stock: p.stock })),
      months,
      recentOrders: orders.slice(-6).reverse().map((o) => ({ id: o.id, code: o.code, name: o.customer.name, total: o.total, status: o.status, createdAt: o.createdAt })),
      drawThisMonth: draws.find((d) => d.month === monthKey(now)) || null,
      currentMonth: monthKey(now),
    };
  }

  const IMG_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
  const SAFE_IMG_PATH_RE = /^img\/[a-zA-Z0-9._-]+$/;
  function checkImage(dataUrl, checkSize = true) {
    const s = String(dataUrl || '');
    if (!IMG_RE.test(s)) throw bad('Formato de imagen no válido (usa JPG, PNG o WEBP)');
    if (checkSize && s.length > 450000) throw bad('La imagen es demasiado pesada. Elige una más pequeña.');
    return s;
  }

  let localSyncPromise = null;
  function hasLocalSync() {
    if (localSyncPromise) return localSyncPromise;
    if (typeof location === 'undefined' || !location.protocol.startsWith('http')) {
      localSyncPromise = Promise.resolve(false);
      return localSyncPromise;
    }
    localSyncPromise = fetch('/api/local-sync/status', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const ok = !!(j && j.ok);
        if (ok) {
          const initVer = (typeof window !== 'undefined' && window.VET_INITIAL_CATALOG && Number(window.VET_INITIAL_CATALOG.version)) || 0;
          if ((data.catalogVersion || 0) > initVer) {
            syncCatalogToDisk().catch(() => {});
          }
        }
        return ok;
      })
      .catch(() => false);
    return localSyncPromise;
  }

  async function uploadImageToDisk(name, dataUrl) {
    checkImage(dataUrl, false);
    const r = await fetch('/api/local-sync/image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, dataUrl }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.path) throw new HttpError(r.status || 500, j.error || 'No se pudo guardar la imagen en img/');
    return j.path;
  }

  async function syncCatalogToDisk(removedImages = []) {
    const version = Date.now();
    const winners = publicWinners(data.draws);
    const r = await fetch('/api/local-sync/catalog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version, settings: data.settings, products: data.products, winners, removedImages }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new HttpError(r.status || 500, j.error || 'No se pudo sincronizar el catálogo');
    data.catalogVersion = j.version || version;
    data.publicWinners = winners;
    persist();
  }
  const readProduct = (b) => ({
    name: str(b.name, { min: 2, max: 120, field: 'El nombre' }),
    description: str(b.description, { max: 600 }),
    details: str(b.details, { max: 2000 }),
    category: str(b.category, { min: 2, max: 40, field: 'La categoría' }),
    price: round2(num(b.price, { min: 0.1, max: 100000, field: 'El precio' })),
    stock: num(b.stock, { min: 0, max: 100000, int: true, field: 'El stock' }),
    active: b.active !== false,
    featured: !!b.featured,
  });
  const findProduct = (id) => { const p = data.products.find((x) => x.id === Number(id)); if (!p) throw new HttpError(404, 'Producto no encontrado'); return p; };

  const STATUSES = ['pagado', 'preparando', 'enviado', 'entregado', 'cancelado'];
  const subView = (s) => ({ ...s, active: isActive(s) });

  function csv() {
    const cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
    const rows = [['Código', 'Nombre', 'Mascota', 'Correo', 'Teléfono', 'Estado', 'Vence', 'Pagos']];
    for (const s of data.subscribers) rows.push([s.code, s.name, s.petName, s.email, s.phone, isActive(s) ? 'Activo' : 'Vencido', s.expiresAt.slice(0, 10), s.payments.length]);
    return '﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n');
  }

  function runDraw() {
    const month = monthKey();
    if (data.draws.some((d) => d.month === month)) throw new HttpError(409, 'Ya se realizó el sorteo de este mes. Si necesitas repetirlo, anula el anterior desde el historial.');
    const eligible = data.subscribers.filter(isActive);
    if (!eligible.length) throw bad('No hay suscriptores activos para sortear');
    const prize = data.settings.prize;
    if (!prize.title) throw bad('Escribe el premio del mes antes de sortear');
    const w = eligible[rnd(eligible.length)];
    const draw = {
      id: nextId('draw'), month, prizeTitle: prize.title, prizeDescription: prize.description, drawnAt: new Date().toISOString(),
      eligibleCount: eligible.length, delivered: false,
      winner: { subscriberId: w.id, code: w.code, name: w.name, petName: w.petName, email: w.email, phone: w.phone },
    };
    data.draws.push(draw);
    persist();
    return { draw, names: eligible.map((s) => s.name.split(/\s+/)[0]) };
  }

  function saveSettings(b) {
    const sub = b.subscription || {};
    const prize = b.prize || {};
    const benefits = (Array.isArray(sub.benefits) ? sub.benefits : []).map((x) => str(x, { max: 140 })).filter(Boolean).slice(0, 8);
    data.settings = {
      storeName: str(b.storeName, { min: 2, max: 60, field: 'El nombre de la veterinaria' }),
      tagline: str(b.tagline, { max: 140 }),
      whatsapp: str(b.whatsapp, { max: 20 }).replace(/\D/g, ''),
      phone: str(b.phone, { max: 30 }), email: str(b.email, { max: 120 }), address: str(b.address, { max: 160 }), hours: str(b.hours, { max: 80 }),
      deliveryFee: round2(num(b.deliveryFee, { min: 0, max: 1000, field: 'El costo de envío' })),
      freeShippingFrom: round2(num(b.freeShippingFrom, { min: 0, max: 100000, field: 'El envío gratis desde' })),
      lowStockAlert: num(b.lowStockAlert, { min: 0, max: 1000, int: true, field: 'El aviso de stock bajo' }),
      subscription: {
        name: str(sub.name, { min: 2, max: 40, field: 'El nombre del club' }),
        price: round2(num(sub.price, { min: 0.1, max: 10000, field: 'El precio de la membresía' })),
        durationDays: num(sub.durationDays, { min: 1, max: 365, int: true, field: 'La duración' }),
        discountPercent: num(sub.discountPercent, { min: 0, max: 50, field: 'El descuento' }),
        benefits,
      },
      prize: { title: str(prize.title, { max: 120 }), description: str(prize.description, { max: 300 }) },
    };
    persist();
    return data.settings;
  }

  function restore(b) {
    const d = b && b.data;
    const ok = d && typeof d === 'object' && ['settings', 'products', 'orders', 'subscribers', 'draws', 'counters'].every((k) => k in d) && Array.isArray(d.products) && Array.isArray(d.orders);
    if (!ok) throw bad('El archivo no es un respaldo válido de este sistema');
    const keepAdmin = data.admin; // la contraseña actual se conserva
    data = { ...empty(), ...d, admin: keepAdmin };
    persist();
  }

  // ---------- rutas ----------
  const routes = [];
  const route = (method, re, fn, admin = false) => routes.push({ method, re: new RegExp('^' + re + '$'), fn, admin });

  route('GET', '/api/store', () => getStore());
  route('POST', '/api/cart/quote', ({ body }) => quote(body));
  route('POST', '/api/orders', async ({ body }) => {
    const res = await createOrder(body);
    if (await hasLocalSync()) await syncCatalogToDisk();
    return res;
  });
  route('POST', '/api/subscribe', ({ body }) => subscribe(body));
  route('POST', '/api/member', ({ body }) => memberLookup(body));

  route('POST', '/api/admin/login', ({ body }) => login(body));
  route('POST', '/api/admin/logout', () => { sessionStorage.removeItem(ADMIN_FLAG); });
  route('GET', '/api/admin/me', () => ({ username: data.admin.username, mustChange: !data.admin.hash }), true);
  route('POST', '/api/admin/password', ({ body }) => changePassword(body), true);
  route('GET', '/api/admin/dashboard', () => dashboard(), true);

  route('GET', '/api/admin/products', () => data.products.slice().sort((a, b) => b.id - a.id), true);
  route('POST', '/api/admin/products', async ({ body }) => {
    const fields = readProduct(body);
    let image = '';
    const sync = await hasLocalSync();
    if (body.imageData) {
      image = sync ? await uploadImageToDisk(fields.name, body.imageData) : checkImage(body.imageData);
    }
    const p = { id: nextId('product'), ...fields, image, createdAt: new Date().toISOString() };
    data.products.push(p);
    persist();
    if (sync) await syncCatalogToDisk();
    return p;
  }, true);
  route('PUT', '/api/admin/products/(\\d+)', async ({ params, body }) => {
    const p = findProduct(params[0]);
    const fields = readProduct(body);
    const prevImage = p.image;
    const removed = [];
    const sync = await hasLocalSync();
    let nextImage = p.image;
    if (body.imageData) {
      nextImage = sync ? await uploadImageToDisk(fields.name, body.imageData) : checkImage(body.imageData);
      if (SAFE_IMG_PATH_RE.test(prevImage)) removed.push(prevImage);
    } else if (body.removeImage) {
      nextImage = '';
      if (SAFE_IMG_PATH_RE.test(prevImage)) removed.push(prevImage);
    }
    Object.assign(p, fields, { image: nextImage });
    persist();
    if (sync) await syncCatalogToDisk(removed);
    return p;
  }, true);
  route('DELETE', '/api/admin/products/(\\d+)', async ({ params }) => {
    const p = findProduct(params[0]);
    const removed = SAFE_IMG_PATH_RE.test(p.image) ? [p.image] : [];
    data.products = data.products.filter((x) => x.id !== Number(params[0]));
    persist();
    if (await hasLocalSync()) await syncCatalogToDisk(removed);
  }, true);

  route('GET', '/api/admin/orders', ({ query }) => {
    let list = data.orders.slice().reverse();
    if (STATUSES.includes(query.status)) list = list.filter((o) => o.status === query.status);
    return list;
  }, true);
  route('PUT', '/api/admin/orders/(\\d+)/status', async ({ params, body }) => {
    const o = data.orders.find((x) => x.id === Number(params[0]));
    if (!o) throw new HttpError(404, 'Pedido no encontrado');
    const status = String(body.status || '');
    if (!STATUSES.includes(status)) throw bad('Estado no válido');
    if (o.status === 'cancelado') throw bad('Un pedido cancelado ya no se puede modificar');
    if (status === o.status) return o;
    if (status === 'cancelado') for (const l of o.items) { const p = data.products.find((x) => x.id === l.productId); if (p) p.stock += l.qty; }
    o.status = status;
    o.history.push({ status, at: new Date().toISOString() });
    persist();
    if (status === 'cancelado' && await hasLocalSync()) await syncCatalogToDisk();
    return o;
  }, true);

  route('GET', '/api/admin/subscribers', () => data.subscribers.slice().sort((a, b) => b.id - a.id).map(subView), true);
  route('GET', '/api/admin/subscribers.csv', () => ({ csv: csv() }), true);
  route('PUT', '/api/admin/subscribers/(\\d+)', ({ params, body }) => {
    const s = data.subscribers.find((x) => x.id === Number(params[0]));
    if (!s) throw new HttpError(404, 'Suscriptor no encontrado');
    const days = data.settings.subscription.durationDays;
    if (body.action === 'extend') {
      const n = num(body.days ?? days, { min: 1, max: 365, int: true, field: 'Los días' });
      s.expiresAt = addDays(isActive(s) ? new Date(s.expiresAt) : new Date(), n).toISOString();
      s.status = 'active';
    } else if (body.action === 'cancel') s.status = 'cancelled';
    else if (body.action === 'reactivate') {
      s.status = 'active';
      if (new Date(s.expiresAt) <= new Date()) s.expiresAt = addDays(new Date(), days).toISOString();
    } else throw bad('Acción no válida');
    persist();
    return subView(s);
  }, true);

  route('GET', '/api/admin/draws', () => ({
    draws: data.draws.slice().sort((a, b) => b.drawnAt.localeCompare(a.drawnAt)),
    eligible: data.subscribers.filter(isActive).length,
    currentMonth: monthKey(),
  }), true);
  route('POST', '/api/admin/draws/run', async () => {
    const res = runDraw();
    if (await hasLocalSync()) await syncCatalogToDisk();
    return res;
  }, true);
  route('PUT', '/api/admin/draws/(\\d+)', async ({ params, body }) => {
    const d = data.draws.find((x) => x.id === Number(params[0]));
    if (!d) throw new HttpError(404, 'Sorteo no encontrado');
    d.delivered = !!body.delivered;
    persist();
    if (await hasLocalSync()) await syncCatalogToDisk();
    return d;
  }, true);
  route('DELETE', '/api/admin/draws/(\\d+)', async ({ params }) => {
    if (!data.draws.some((x) => x.id === Number(params[0]))) throw new HttpError(404, 'Sorteo no encontrado');
    data.draws = data.draws.filter((x) => x.id !== Number(params[0]));
    persist();
    if (await hasLocalSync()) await syncCatalogToDisk();
  }, true);
  route('POST', '/api/admin/sync', async () => {
    if (!(await hasLocalSync())) throw bad('Abre el panel con iniciar.bat para sincronizar con index.html y Git');
    await syncCatalogToDisk();
  }, true);

  route('GET', '/api/admin/settings', () => data.settings, true);
  route('PUT', '/api/admin/settings', async ({ body }) => {
    const saved = saveSettings(body);
    if (await hasLocalSync()) await syncCatalogToDisk();
    return saved;
  }, true);
  route('GET', '/api/admin/backup', () => ({ data: { ...data, admin: undefined } }), true);
  route('POST', '/api/admin/restore', async ({ body }) => {
    restore(body);
    if (await hasLocalSync()) {
      for (const p of data.products) {
        if (p.image && IMG_RE.test(p.image)) {
          p.image = await uploadImageToDisk(p.name, p.image);
        }
      }
      await syncCatalogToDisk();
    }
  }, true);

  async function request(method, url, body) {
    const [path, qs] = url.split('?');
    const query = Object.fromEntries(new URLSearchParams(qs || ''));
    for (const r of routes) {
      if (r.method !== method) continue;
      const m = r.re.exec(path);
      if (!m) continue;
      refresh();
      if (r.admin && !isAdmin()) throw new HttpError(401, 'Sesión vencida. Inicia sesión de nuevo.');
      const out = await r.fn({ params: m.slice(1), query, body: body ? structuredClone(body) : {} });
      return out === undefined ? { ok: true } : structuredClone(out);
    }
    throw new HttpError(404, 'Ruta no encontrada');
  }

  refresh();
  hasLocalSync();
  window.LocalAPI = { request, hasLocalSync };
})();
