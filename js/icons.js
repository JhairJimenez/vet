// Biblioteca compartida de íconos e ilustraciones SVG detalladas para tienda y panel.
(() => {
  'use strict';

  const UI = {
    paw: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 13.5c-2.6 0-4.8 2-5.2 4.3-.3 1.7.9 3 2.5 2.8 1-.1 1.8-.5 2.7-.5s1.7.4 2.7.5c1.6.2 2.8-1.1 2.5-2.8-.4-2.3-2.6-4.3-5.2-4.3Z" fill="currentColor" fill-opacity=".18"/>
      <ellipse cx="6.2" cy="11.2" rx="1.9" ry="2.5" transform="rotate(-18 6.2 11.2)" fill="currentColor" fill-opacity=".16"/>
      <ellipse cx="9.8" cy="7.4" rx="1.8" ry="2.6" transform="rotate(-6 9.8 7.4)" fill="currentColor" fill-opacity=".16"/>
      <ellipse cx="14.2" cy="7.4" rx="1.8" ry="2.6" transform="rotate(6 14.2 7.4)" fill="currentColor" fill-opacity=".16"/>
      <ellipse cx="17.8" cy="11.2" rx="1.9" ry="2.5" transform="rotate(18 17.8 11.2)" fill="currentColor" fill-opacity=".16"/>
      <path d="M10.4 16.2c.5-.6 1-.9 1.6-.9"/>
    </svg>`,

    cart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M2.5 4h2.8l2.1 10.2a1.8 1.8 0 0 0 1.8 1.4h8.9a1.8 1.8 0 0 0 1.7-1.3l1.6-6.3H6.1" fill="currentColor" fill-opacity=".12"/>
      <path d="M2.5 4h2.8l2.1 10.2a1.8 1.8 0 0 0 1.8 1.4h8.9a1.8 1.8 0 0 0 1.7-1.3l1.6-6.3H6.1"/>
      <path d="M10 11.5h8.2M11 8v7.6M15.2 8v7.6"/>
      <circle cx="9.5" cy="19.5" r="1.6" fill="currentColor" fill-opacity=".2"/>
      <circle cx="17.5" cy="19.5" r="1.6" fill="currentColor" fill-opacity=".2"/>
    </svg>`,

    clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9.2" fill="currentColor" fill-opacity=".12"/>
      <path d="M12 6.8V12l3.6 2.1"/>
      <path d="M12 4.3v.6M12 19.1v.6M4.3 12h.6M19.1 12h.6"/>
    </svg>`,

    pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0c0 5.4 6.5 11 6.5 11Z" fill="currentColor" fill-opacity=".15"/>
      <circle cx="12" cy="10" r="2.5" fill="#fff" fill-opacity=".7"/>
      <path d="M7.5 21.5h9" stroke-opacity=".45"/>
    </svg>`,

    truck: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M2.5 6.5h11.5v9.5H2.5z" fill="currentColor" fill-opacity=".14"/>
      <path d="M14 9h4.2l3.3 3.4V16H14V9Z" fill="currentColor" fill-opacity=".08"/>
      <path d="M16 11h3.2l1.3 1.4H16V11Z"/>
      <circle cx="7" cy="17.5" r="2" fill="#fff"/>
      <circle cx="17.5" cy="17.5" r="2" fill="#fff"/>
      <path d="M9 16h6.5M2.5 10h2.5"/>
    </svg>`,

    card: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="2.5" y="5" width="19" height="14" rx="2.6" fill="currentColor" fill-opacity=".14"/>
      <path d="M2.5 9.5h19"/>
      <rect x="5.5" y="12.5" width="4" height="3" rx=".7" fill="currentColor" fill-opacity=".2"/>
      <path d="M13 14.5h5.5M15.5 12.5h3"/>
    </svg>`,

    gift: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="3" y="8" width="18" height="3.5" rx="1" fill="currentColor" fill-opacity=".18"/>
      <path d="M4.5 11.5h15v8a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5v-8Z" fill="currentColor" fill-opacity=".1"/>
      <path d="M12 8v13"/>
      <path d="M12 8H8.6a2.1 2.1 0 1 1 0-4.2C10.8 3.8 12 8 12 8Zm0 0h3.4a2.1 2.1 0 1 0 0-4.2C13.2 3.8 12 8 12 8Z"/>
    </svg>`,

    whatsapp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 2.8a9.1 9.1 0 0 0-7.8 13.8L3 21l4.6-1.2A9.1 9.1 0 1 0 12 2.8Z" fill="currentColor" fill-opacity=".16"/>
      <path d="M9.4 8.5c-.3 0-.7.2-.9.6-.4.7-.3 1.7.4 2.8.9 1.5 2.3 2.7 4 3.4 1 .4 1.9.3 2.5-.2.3-.3.5-.7.4-1l-.9-1.1c-.2-.2-.5-.3-.8-.1l-.8.5c-.2.1-.5.1-.7 0a6.2 6.2 0 0 1-1.9-1.7c-.2-.2-.2-.5 0-.7l.4-.7c.2-.3.1-.6 0-.9l-.8-1.2c-.2-.3-.5-.4-.9-.4Z" fill="currentColor"/>
    </svg>`,

    search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="10.8" cy="10.8" r="6.8" fill="currentColor" fill-opacity=".12"/>
      <path d="M8.5 8.5a3.5 3.5 0 0 1 4.2-.5M16 16l4.8 4.8"/>
    </svg>`,

    zoomIn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.8" fill="currentColor" fill-opacity=".12"/>
      <path d="M10.5 7.8v5.4M7.8 10.5h5.4M15.8 15.8l4.7 4.7"/>
    </svg>`,

    zoomOut: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.8" fill="currentColor" fill-opacity=".12"/>
      <path d="M7.8 10.5h5.4M15.8 15.8l4.7 4.7"/>
    </svg>`,

    stethoscope: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M5.5 4v4.5a4.5 4.5 0 0 0 9 0V4"/>
      <path d="M4 4h2.5M13.5 4H16"/>
      <path d="M10 13v2.5a4.8 4.8 0 0 0 9.5.8V12"/>
      <circle cx="19.5" cy="10" r="2.2" fill="currentColor" fill-opacity=".2"/>
    </svg>`,

    store: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3.5 9.5 5 4.5h14l1.5 5a2.5 2.5 0 0 1-4.8 0 2.5 2.5 0 0 1-4.9 0 2.5 2.5 0 0 1-4.8 0 2.5 2.5 0 0 1-2.5 0Z" fill="currentColor" fill-opacity=".16"/>
      <path d="M5 11.5v8h14v-8"/>
      <path d="M9.5 19.5v-5h5v5"/>
    </svg>`,

    box: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 2.8 20 7v10l-8 4.2L4 17V7l8-4.2Z" fill="currentColor" fill-opacity=".12"/>
      <path d="M4 7l8 4.2L20 7M12 11.2v10M8.2 4.8l7.8 4.1"/>
    </svg>`,

    star: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true">
      <path d="m12 3.2 2.6 5.4 6 .9-4.3 4.2 1 6-5.3-2.8-5.3 2.8 1-6-4.3-4.2 6-.9L12 3.2Z"/>
    </svg>`,

    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9.2" fill="currentColor" fill-opacity=".15"/>
      <path d="m8.2 12.2 2.6 2.6 5.2-5.4"/>
    </svg>`,

    chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3.5 3.5v17h17"/>
      <rect x="6.5" y="12.5" width="3" height="5.5" rx=".6" fill="currentColor" fill-opacity=".2"/>
      <rect x="11.5" y="9" width="3" height="9" rx=".6" fill="currentColor" fill-opacity=".2"/>
      <rect x="16.5" y="5.5" width="3" height="12.5" rx=".6" fill="currentColor" fill-opacity=".2"/>
    </svg>`,

    receipt: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M5.5 3.5h13v17l-2.2-1.5-2.1 1.5L12 19l-2.2 1.5-2.1-1.5-2.2 1.5v-17Z" fill="currentColor" fill-opacity=".12"/>
      <path d="M8.8 8.2h6.4M8.8 11.8h6.4M8.8 15.2h4"/>
    </svg>`,

    dog: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M7 9.5 4.2 6.8a1.4 1.4 0 0 0-2.2 1.2l.4 3.4A2.5 2.5 0 0 0 4.8 13.5H6v3.8a2.7 2.7 0 0 0 2.7 2.7h6.6a2.7 2.7 0 0 0 2.7-2.7v-3.8h1.2a2.5 2.5 0 0 0 2.4-2.1l.4-3.4a1.4 1.4 0 0 0-2.2-1.2L17 9.5a7.3 7.3 0 0 0-10 0Z" fill="currentColor" fill-opacity=".14"/>
      <circle cx="9.2" cy="12.5" r=".9" fill="currentColor"/>
      <circle cx="14.8" cy="12.5" r=".9" fill="currentColor"/>
      <path d="M10.8 15.2h2.4l-1.2 1.4-1.2-1.4Z" fill="currentColor"/>
    </svg>`,

    settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 3.2 13.6 5a1.5 1.5 0 0 0 1.6.4l2.2-.7 1.6 1.6-.7 2.2a1.5 1.5 0 0 0 .4 1.6l1.8 1.6v2.2l-1.8 1.6a1.5 1.5 0 0 0-.4 1.6l.7 2.2-1.6 1.6-2.2-.7a1.5 1.5 0 0 0-1.6.4L12 20.8l-1.6-1.8a1.5 1.5 0 0 0-1.6-.4l-2.2.7-1.6-1.6.7-2.2a1.5 1.5 0 0 0-.4-1.6L3.2 12v-2.2l1.8-1.6a1.5 1.5 0 0 0 .4-1.6L4.7 4.4 6.3 2.8l2.2.7a1.5 1.5 0 0 0 1.6-.4L12 3.2Z" fill="currentColor" fill-opacity=".13"/>
      <circle cx="12" cy="12" r="3" fill="#fff" fill-opacity=".75"/>
    </svg>`,

    trophy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M7.5 4.5h9v5.2a4.5 4.5 0 0 1-9 0V4.5Z" fill="currentColor" fill-opacity=".2"/>
      <path d="M7.5 6H4.8a1.5 1.5 0 0 0-1.5 1.5c0 2 1.4 3.5 3.6 3.5h.6M16.5 6h2.7a1.5 1.5 0 0 1 1.5 1.5c0 2-1.4 3.5-3.6 3.5h-.6"/>
      <path d="M12 14.2V19M8.5 19.5h7"/>
    </svg>`,

    arrowLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M19 12H5M11 6l-6 6 6 6"/>
    </svg>`,

    party: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m8 40 8.5-22.5L30.5 31.5 8 40Z" fill="#f6b500" fill-opacity=".35" stroke="#0b5d66"/>
      <path d="M13 28.5 20.5 36M16 21l11 11" stroke="#0b5d66"/>
      <path d="M26 11c2-3 5-4 8-3M33 21c3-1 6 0 8 2M21 7v4" stroke="#f6b500"/>
      <circle cx="38" cy="12" r="2.2" fill="#1ea851" stroke="none"/>
      <circle cx="30" cy="17" r="1.8" fill="#0b5d66" stroke="none"/>
      <circle cx="40" cy="27" r="2" fill="#f6b500" stroke="none"/>
    </svg>`,

    pets: `<svg viewBox="0 0 48 48" fill="none" stroke="#0b5d66" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="24" cy="24" r="20" fill="#e1f0ee" stroke="#0b5d66"/>
      <path d="M17 20c-1.5-2.5-4.5-2.8-5.5-.8-.8 1.5.5 3.6 2 4.6v4.2a3.5 3.5 0 0 0 3.5 3.5h14a3.5 3.5 0 0 0 3.5-3.5v-4.2c1.5-1 2.8-3.1 2-4.6-1-2-4-1.7-5.5.8a11 11 0 0 0-14 0Z" fill="#fff"/>
      <circle cx="20.5" cy="24.5" r="1.3" fill="#0b5d66" stroke="none"/>
      <circle cx="27.5" cy="24.5" r="1.3" fill="#0b5d66" stroke="none"/>
      <path d="M22.5 27.5h3l-1.5 1.8-1.5-1.8Z" fill="#f6b500" stroke="#0b5d66" stroke-width="1.5"/>
    </svg>`,
  };

  // Ilustraciones detalladas para productos sin foto según categoría
  const CATEGORY_ART = {
    food: `<svg viewBox="0 0 48 48" fill="none" stroke="#0b5d66" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 25c1.5-5.5 6.3-9 12-9s10.5 3.5 12 9" fill="#f6b500" fill-opacity=".35"/>
      <circle cx="18.5" cy="21" r="1.6" fill="#0b5d66" stroke="none"/>
      <circle cx="24" cy="18.8" r="1.6" fill="#0b5d66" stroke="none"/>
      <circle cx="29.5" cy="21.5" r="1.6" fill="#0b5d66" stroke="none"/>
      <path d="M7.5 25.5h33l-2.6 10.5a2.5 2.5 0 0 1-2.4 1.9H12.5a2.5 2.5 0 0 1-2.4-1.9L7.5 25.5Z" fill="#fff"/>
      <path d="M18.5 31.8h11M18 30.8a1.1 1.1 0 1 0 0 2.2M30 30.8a1.1 1.1 0 1 1 0 2.2" stroke="#f6b500" stroke-width="2.2"/>
    </svg>`,

    hygiene: `<svg viewBox="0 0 48 48" fill="none" stroke="#0b5d66" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M24 10v5M19 10h8.5l2 2.2M20.5 15h7v3.5h-7z" fill="#f6b500" fill-opacity=".3"/>
      <rect x="14.5" y="18.5" width="19" height="21" rx="5" fill="#fff"/>
      <rect x="18" y="23.5" width="12" height="10" rx="2.5" fill="#e1f0ee"/>
      <path d="M24 26.2c1.4 1.8 2.1 3 2.1 4a2.1 2.1 0 1 1-4.2 0c0-1 .7-2.2 2.1-4Z" fill="#0b5d66" fill-opacity=".35"/>
      <circle cx="38" cy="13" r="2.2" fill="#fff"/>
      <circle cx="11" cy="15" r="1.6" fill="#fff"/>
    </svg>`,

    health: `<svg viewBox="0 0 48 48" fill="none" stroke="#0b5d66" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="14" y="16" width="20" height="23" rx="4" fill="#fff"/>
      <rect x="17" y="10" width="14" height="6" rx="1.8" fill="#f6b500" fill-opacity=".4"/>
      <path d="M20 10v6M24 10v6M28 10v6"/>
      <path d="M24 22.5v10M19 27.5h10" stroke="#1ea851" stroke-width="3"/>
    </svg>`,

    accessories: `<svg viewBox="0 0 48 48" fill="none" stroke="#0b5d66" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <ellipse cx="24" cy="19.5" rx="14.5" ry="7.5" fill="#fff"/>
      <ellipse cx="24" cy="18.5" rx="10" ry="4" fill="#e1f0ee"/>
      <rect x="21.5" y="24.5" width="5" height="4" rx="1" fill="#f6b500"/>
      <circle cx="24" cy="34.5" r="5" fill="#f6b500" fill-opacity=".45"/>
      <path d="M24 28.5v1.5M22.2 34.5h3.6M24 32.7v3.6"/>
    </svg>`,

    beds: `<svg viewBox="0 0 48 48" fill="none" stroke="#0b5d66" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M8 26c0-5.8 7.2-10 16-10s16 4.2 16 10v6.5c0 3.3-7.2 6-16 6s-16-2.7-16-6V26Z" fill="#fff"/>
      <ellipse cx="24" cy="26.5" rx="11.5" ry="5.8" fill="#f6b500" fill-opacity=".28"/>
      <path d="M12.5 32.5c3.5 1.8 7.5 2.5 11.5 2.5s8-.7 11.5-2.5"/>
    </svg>`,

    toys: `<svg viewBox="0 0 48 48" fill="none" stroke="#0b5d66" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="24" cy="24" r="14.5" fill="#f6b500" fill-opacity=".38"/>
      <path d="M13.5 14c4 4 4 16 0 20M34.5 14c-4 4-4 16 0 20" stroke="#fff" stroke-width="2.6"/>
      <circle cx="24" cy="24" r="14.5"/>
      <path d="m24 19 1.4 2.9 3.2.5-2.3 2.2.6 3.2-2.9-1.5-2.9 1.5.6-3.2-2.3-2.2 3.2-.5L24 19Z" fill="#fff"/>
    </svg>`,

    default: `<svg viewBox="0 0 48 48" fill="none" stroke="#0b5d66" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M24 25.5c-4.8 0-8.8 3.6-9.5 7.9-.5 3.1 1.7 5.4 4.6 5.1 1.8-.2 3.3-.9 4.9-.9s3.1.7 4.9.9c2.9.3 5.1-2 4.6-5.1-.7-4.3-4.7-7.9-9.5-7.9Z" fill="#f6b500" fill-opacity=".35"/>
      <ellipse cx="13.2" cy="21" rx="3.4" ry="4.5" transform="rotate(-18 13.2 21)" fill="#fff"/>
      <ellipse cx="19.8" cy="14" rx="3.2" ry="4.6" transform="rotate(-6 19.8 14)" fill="#fff"/>
      <ellipse cx="28.2" cy="14" rx="3.2" ry="4.6" transform="rotate(6 28.2 14)" fill="#fff"/>
      <ellipse cx="34.8" cy="21" rx="3.4" ry="4.5" transform="rotate(18 34.8 21)" fill="#fff"/>
    </svg>`,
  };

  function svg(name, cls = 'ico') {
    const raw = UI[name] || UI.paw;
    return `<span class="${cls}" aria-hidden="true">${raw}</span>`;
  }

  function category(cat, cls = 'ico-art') {
    const c = String(cat || '').toLowerCase();
    const key = c.includes('alim')
      ? 'food'
      : c.includes('higi')
        ? 'hygiene'
        : c.includes('salud')
          ? 'health'
          : c.includes('acces')
            ? 'accessories'
            : c.includes('cama')
              ? 'beds'
              : c.includes('jug')
                ? 'toys'
                : 'default';
    return `<span class="${cls}" aria-hidden="true">${CATEGORY_ART[key]}</span>`;
  }

  window.VetIcons = { svg, category };
})();
