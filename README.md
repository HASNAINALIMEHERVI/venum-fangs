# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Black Loom checkout rollout

Set `FIREBASE_SERVICE_ACCOUNT_JSON` in the Vercel **server** environment using a
service account with Firestore document access. Keep this value out of Vite
variables, source control and logs. `RESEND_API_KEY` is used for receipts and
dispatch emails. Each existing store administrator needs an `admins/{uid}`
document for their Firebase account.

Verify the checkout API and tracking against a staging Firestore project before
production rollout. Test both payment methods, both bundle types, preorder
limits, last-unit concurrent orders, checkout retries, guest order tracking and
admin access. Coordinate publishing the web deployment and Firestore rules:
closing direct client writes while old checkout code is still serving will
prevent that checkout from placing orders. Configure Firestore TTL on
`checkout_limits.expiresAt` to remove expired rate-limit documents.

The homepage uses a published hoodie drop with linked Hoodie products and both
desktop and mobile banners. Enable the campaign by publishing these assets and
the correct drop schedule in Launch Manager. Use actual garment photography.
