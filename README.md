# Roselle Beauty Studio — Angular 22

The original six-page HTML website is converted to Angular 22.3.3. Every page and shared UI component has its own `.component.html`, `.component.css`, and `.component.ts` file. The original site remains in the sibling `beauty-studio/` folder.

## Run

```powershell
cd C:\DeepakWorking\Saloon\beauty-studio-angular
npm install
npm start
```

Open [http://127.0.0.1:4200/](http://127.0.0.1:4200/). For a production bundle, run `npm run build`.

## Structure

For Vercel hosting and the required separately hosted API, see [DEPLOYMENT.md](DEPLOYMENT.md).

- `src/app/pages/`: Home, About, Services, Service Details, Products, Contact.
- `src/app/shared/`: Brand, Header, Footer, Cart, Gallery, Service Card.
- `src/app/data/catalogue.ts`: typed sample treatments and products.
- `src/app/core/cart.service.ts`: shopping bag signals and browser storage.
- `src/app/app.routes.ts`: client-side routes, plus redirects from the former `.html` paths.
- `src/styles.css`, `src/responsive.css`: shared original design and responsive styles; each component also has its own CSS.
- `public/assets/`: local images, fonts, icons and Bootstrap CSS.

Angular bindings and signals drive filters, gallery, menu, cart and FAQ. The booking page uses a typed reactive form with India Standard Time date validation. Booking and newsletter actions are explicit demos: no personal data is submitted, and no booking or order is confirmed.

The written brief did not contain its referenced screenshot, so the visual conversion follows the completed HTML site. All contact details, products, prices and reviews remain illustrative.
