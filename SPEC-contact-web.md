# Contact web implementation

## Objective
Turn `/contact` from a local preview form into a persisted appointment request form. The visitor enters contact information, treatment, preferred date and time, then sees a saved reference.

## API dependency
The contract and database design are in `../beauty-studio-api/SPEC-contact.md`. Angular calls `GET /api/contact/options` for treatments and times, and `POST /api/contact/requests` for submission. The development proxy in `proxy.conf.json` routes `/api` to `http://127.0.0.1:5107`.

## Behavior
- Keep the current field validation and query-parameter presets for treatment and package links.
- Only show treatments and slots loaded from the API. Disable submission until loading succeeds.
- On submit, prevent repeated clicks, send JSON, and display the returned reference and pending status.
- On an API failure, retain field values and show an error so the visitor can retry.
- The booking is a request. Staff confirmation remains a separate process.
- Studio address, phone, email, and map are sample content until the owner supplies verified details. Do not imply these placeholders can receive messages.

## Commands and verification
Run `npm run build`. Start the Beauty API on port 5107 and `npm start` for Angular. Open `/contact`, verify the treatment and slot options load, send a valid request, and confirm the reference appears. Test an invalid field and an unavailable API. The production host must proxy `/api` to Beauty API.
