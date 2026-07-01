# FinVault - Product Requirements

## Overview
A 100% offline personal finance mobile app for Indian users. Built with React Native + Expo + TypeScript. All data lives on-device in SQLite via `expo-sqlite`. No login, no server, no network requests.

Currency: INR (₹). Date format: DD/MM/YYYY.

## Architecture
- **Data layer:** SQLite (expo-sqlite) with dedicated repository/DAO functions in `/app/frontend/src/db/repository.ts`. Web preview uses an in-memory shim `database.web.ts` (not for production; mobile uses real SQLite).
- **State/reactivity:** Lightweight pub/sub `dataBus` triggers screen refreshes after mutations.
- **UI:** Material 3-inspired glassmorphism dark theme with emerald accents (also has a light mode). All screens use `SafeAreaView`, custom Toast host, and reusable components (`GlassCard`, `LabeledInput`, `OptionRow`, `PrimaryButton`, `Pill`, `EmptyState`).
- **Navigation:** Bottom tabs (Home, Accounts, Portfolio, More) with a central Floating Action Button linking to `/add`.
- **Charts:** `react-native-gifted-charts` (Bar, Pie/Donut, Line).

## Screens
- Dashboard (`/tabs/dashboard`): Net Worth hero (with 30-day sparkline), quick stats, bank accounts carousel, recent transactions.
- Accounts (`/tabs/accounts`, `/account/edit`, `/account/[id]`): list + detail + create + delete + balance.
- Transactions (`/add`, `/transactions`, `/transaction/[id]`): income/expense/transfer with filters and search.
- Portfolio (`/tabs/portfolio`): tabbed view for Stocks, Mutual Funds, Loans, Relatives, Goals.
- Loans (`/loan/edit`, `/loan/[id]`): principal/outstanding/EMI/interest, payment history, EMI reminder scheduling.
- Relatives (`/relative/edit`, `/relative/[id]`): given/borrowed tracking with repayments.
- Goals (`/goal/edit`, `/goal/[id]`): target-based savings with contribution history.
- Investments (`/investment/edit`, `/investment/[id]`): stocks & mutual funds with P/L.
- Analytics (`/analytics`): Cash flow, monthly trend bar chart, expense donut, asset allocation.
- Net Worth (`/net-worth`): Manual assets & liabilities.
- Categories (`/categories`), Recurring/Reminders (`/recurring`), Backup/Restore (`/backup`), Export PDF/Excel (`/export`), Global Search (`/search`), More/Settings (`/tabs/more`).

## Features
- Multi-account (4+ accounts) with automatic balance calculation from opening balance + transactions.
- Every transaction links to a bank account (transfer also links a destination account).
- Automatic net-worth calculation across bank balances + investments + assets + receivables − liabilities − loans − payables.
- Custom categories & tags on transactions.
- Global search across notes/tags; filter list by kind.
- Local (offline) notifications for EMI/recurring reminders via `expo-notifications`.
- Backup/Restore via JSON file (share sheet).
- Export reports as PDF (via `expo-print`) and Excel (via `xlsx` + share sheet).
- Dark/Light theme toggle persisted in AsyncStorage.

## Integrations
None. 100% offline. No 3rd-party services.

## Testing notes
No auth. On first launch the app shows the dashboard with an "Add your first bank account" CTA. Test flow: add account → add transaction → verify balances/net-worth update across dashboard/accounts/portfolio.
