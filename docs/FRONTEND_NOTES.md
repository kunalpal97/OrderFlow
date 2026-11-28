# Frontend Notes — How Everything Works

This guide explains every part of the `frontend/` codebase in simple words: what each file does, how data flows from the UI to the backend, and what UI problems were solved.

---

## 1. Folder Structure

```
frontend/
├── src/
│   ├── main.tsx                     # React entry point
│   ├── App.tsx                      # Router, React Query provider, dark mode, toasts
│   ├── index.css                    # Tailwind base + custom scrollbar
│   ├── types/index.ts               # TypeScript interfaces + status colors/transitions
│   ├── api/
│   │   ├── client.ts                # Axios instance + friendly error normalizer
│   │   └── index.ts                 # Typed API functions (fetchProducts, createOrder, etc.)
│   ├── store/
│   │   └── cartStore.ts             # Zustand store for the Order Bag
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Navbar.tsx           # Top navigation bar, live bag badge, theme toggle
│   │   │   └── StatusBadge.tsx      # Color-coded status pill (Placed/Packed/Shipped/Cancelled)
│   │   ├── catalogue/
│   │   │   ├── ProductImage.tsx     # Safe image loader with clean fallback placeholder
│   │   │   ├── ProductCard.tsx      # Uniform product card with quick-add controls
│   │   │   └── ProductDetailModal.tsx # Full-viewport modal (via React Portal)
│   │   ├── cart/
│   │   │   └── CartPanel.tsx        # Sticky Order Bag with thumbnails, totals & submit
│   │   ├── orders/
│   │   │   ├── OrderRow.tsx         # Clickable summary row in the orders list
│   │   │   └── OrderDetail.tsx      # Full order view, status action buttons & timeline
│   │   └── dashboard/
│   │       └── DashboardStats.tsx   # Live KPI cards & status breakdown
│   └── pages/
│       ├── DashboardPage.tsx        # /
│       ├── CreateOrderPage.tsx      # /create (Catalogue + Order Bag)
│       ├── OrdersPage.tsx           # /orders (Search, Filter, Pagination)
│       └── OrderDetailPage.tsx      # /orders/:id
├── vite.config.ts                   # Dev server + /api and /static proxy to :8000
├── nginx.conf                       # Production Nginx reverse proxy + SPA fallback
└── Dockerfile                       # Multi-stage Node build → Nginx runtime
```

---

## 2. Core Problems Solved (In Simple Words)

### Problem 1: Modal Clipping When Scrolled Down
**What went wrong:** Putting a `position: fixed` modal inside a page that uses a CSS `transform` animation (`animate-slide-up`) traps the modal inside that page container instead of centering it on the screen.

**How we solved it (`ProductDetailModal.tsx`):**
- Used `createPortal(..., document.body)` so the modal always renders directly on `<body>`, above everything else (`z-[100]`), perfectly centered regardless of scroll position.
- Added `Escape` key closing, backdrop click closing, `max-h-[90vh]` internal scrolling, and a full-bleed left product image showcase.

---

### Problem 2: Broken Image Icons When an Image Is Missing
**How we solved it (`ProductImage.tsx`):**
- Built one reusable `<ProductImage />` component used by `ProductCard`, `ProductDetailModal`, and `CartPanel`.
- If `image_url` is empty or fails to load (`onError`), it cleanly switches to a minimal placeholder icon with the product SKU—never showing a broken image icon.

---

### Problem 3: Keeping UI Stock & Order Status in Sync
**How we solved it (`React Query` + `Zustand`):**
- **Zustand (`cartStore.ts`)** manages the local Order Bag (adding items, capping quantity at `product.stock`, calculating totals, clearing after order placement).
- **React Query** manages all server data (`products`, `orders`, `order`, `dashboard`). It polls every 10–15 seconds for live updates and automatically invalidates cached queries when an order is placed or a status changes.

---

### Problem 4: Clear Error Feedback & Debounced Search
- **Friendly API Errors (`api/client.ts`):** An Axios response interceptor extracts both `detail.message` and `detail.errors` from FastAPI `422` / `409` responses into `err.friendlyMessage` and `err.fieldErrors`. Both `CartPanel` (inline red alert + toast) and `OrderDetail` display exact server messages.
- **Debounced Search (`OrdersPage.tsx`):** Typing in the order reference search box waits `350ms` before calling the API, preventing unnecessary network requests on every keystroke.
- **Network Outage Handling (`CreateOrderPage.tsx`):** If the backend is unreachable, the page displays an explicit error card with a **Retry** button.

---

### Problem 5: Uniform Card Alignment & Readable Numbers
- Every `ProductCard` uses fixed minimum heights on the title (`min-h-[2.5rem]`) and description (`min-h-[2.25rem]`) so prices and **Add** buttons align horizontally across every row.
- Prices, quantities, and stock counts use `tabular-nums` with `Plus Jakarta Sans` + `JetBrains Mono` so numbers and SKUs align cleanly.
