# FoodStock

Online food ordering and warehouse management, built as a **frontend-only React app**. There's no backend or database: seed data lives in JSON files and everything you do in the app is saved in your browser.

**Live site:** https://moecode-c.github.io/FoodStock/

## Demo accounts

All of these are in [`src/data/users.json`](src/data/users.json). The sign-in page also has one-click buttons for them.

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@foodstock.eg` | `admin123` |
| Warehouse employee | `karim@foodstock.eg` | `warehouse123` |
| Delivery agent | `youssef@foodstock.eg` | `agent123` |
| Customer | `salma@example.com` | `customer123` |

These are demo passwords stored in plain text in a public repo. Never put a real password in the JSON files.

## What each role can do

- **Customer:**
  - Register and sign in
  - Browse and search the catalogue
  - Manage a basket
  - Check out with cash on delivery to a Cairo delivery zone
  - Track orders through *Pending → Preparing → Out for Delivery → Delivered*
  - Cancel an order while it's still pending
  - Manage addresses and account details
- **Warehouse employee:**
  - Work the order queue (verify, pick line by line, mark packed)
  - Print a pick list and dispatch sheet
  - Adjust stock with a reason
  - Add and edit products
- **Administrator:**
  - See the overview dashboard
  - Do everything a warehouse employee can
  - Assign packed orders to delivery agents, and re-dispatch after a failed attempt
  - Manage staff and customer accounts
  - Run sales, orders and inventory reports (CSV export and print)
- **Delivery agent:**
  - See their own run sheet
  - Confirm delivery with cash collected
  - Log a failed attempt with a reason, which sends the order back to the admin

Stock is checked when an order is placed. If something sold out in the meantime, the customer is told what's short and can fix the basket in one click. Notifications (the bell icon) stand in for email and SMS.

## How the data works

- `src/data/*.json` is the **seed**: users, categories, products, orders, and the delivery zones in `meta.json`. Edit these files to change the starting data.
- On first load the seed is copied into `localStorage`. Every change after that (orders, stock, accounts) is saved there, so it survives a refresh.
- Seed dates are moved forward on first load so the newest order is from today, which keeps the dashboard and reports looking current.
- **Reset demo data** (in the storefront footer) goes back to the JSON seed.
- Each browser tab keeps its own sign-in. Open the store as a customer in one tab and the console as warehouse staff in another, and changes show up in both straight away.
- All data access goes through [`src/store/actions.js`](src/store/actions.js). If you add a real API later, only that file needs to change.

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:5173/FoodStock/.

## Deploy

Every push to `main` builds and publishes the site with GitHub Actions (`.github/workflows/deploy.yml`). The build copies `index.html` to `404.html` so that deep links like `/FoodStock/orders/…` work on GitHub Pages.

## Stack

React 19, React Router, Vite and lucide-react icons. Styling is plain CSS with custom properties; the charts are hand-drawn SVG. Product photos are hotlinked from Unsplash.
