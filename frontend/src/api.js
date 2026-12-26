export const API_BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://127.0.0.1:8000" : "/api");

export const HERO_SPREAD_IMAGE =
  "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=1400&q=85";

export const DISH_CATALOG = {
  chai: {
    image:
      "https://images.unsplash.com/photo-1530244534845-4a0c319f41e3?auto=format&fit=crop&w=900&q=85",
    badge: "Clay Kulhad",
    spice: "Aromatic Cardamom",
    origin: "Grand Trunk Road",
    desc: "Slow-simmered Assam tea leaves, crushed green cardamom, and velvety milk poured steaming into a fired-clay kulhad.",
  },
  naan: {
    image:
      "https://images.unsplash.com/photo-1697155406014-04dc649b0953?auto=format&fit=crop&w=900&q=85",
    badge: "Charcoal Tandoor",
    spice: "Desi Ghee Glaze",
    origin: "Clay Oven",
    desc: "Hand-stretched dough slapped onto blazing tandoor walls until blistered, finished with clarified butter and nigella seeds.",
  },
  karahi: {
    image:
      "https://images.unsplash.com/photo-1742599361498-79824d24e355?auto=format&fit=crop&w=900&q=85",
    badge: "Iron Wok Special",
    spice: "Fiery Black Pepper",
    origin: "Lahori Highway",
    desc: "High-flame iron karahi seared with vine-ripened tomatoes, julienned ginger, green chilies, and hand-pounded coriander.",
  },
  biryani: {
    image:
      "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=85",
    badge: "Copper Handi",
    spice: "Saffron Dum",
    origin: "Karachi Kitchen",
    desc: "Aged basmati rice layered with saffron threads, crispy birista onions, fresh mint, and slow-steamed spice masala.",
  },
};

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("dhaba_user") || "null");
  } catch {
    return null;
  }
}

export function setStoredUser(user) {
  localStorage.setItem("dhaba_user", JSON.stringify(user));
}

export function clearStoredUser() {
  localStorage.removeItem("dhaba_user");
}

export async function apiRequest(path, options = {}) {
  const user = getStoredUser();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (user?.id) {
    headers["X-User-Id"] = String(user.id);
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data.detail)
      ? data.detail.map((e) => e.msg).join(", ")
      : data.detail || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data;
}
