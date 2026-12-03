# BAXTER COMMAND

## Frontend files

The login page is the initial view in `frontend/index.html`, with its visual styles in
`frontend/styles.css` and behavior in `frontend/app.js`. Keep these files together in
the `frontend` folder. The existing command dashboard is revealed after successful authentication.

The login and registration forms send requests to `http://localhost:5000`. The
backend must allow the frontend's origin through CORS. Login sends
`POST /api/auth/login` with `{ "email", "password" }`. A successful login must
return JSON with a non-empty JWT in `token`, `accessToken`, or `access_token`.
Authentication failures should use an appropriate HTTP status; `401` and `403`
are shown as invalid credentials.

Registration sends `POST /api/auth/register` with `{ "fullName", "email",
"password" }`. Password confirmation is checked in the browser and is not sent.
The API must check for duplicate email addresses and hash passwords with bcrypt
before storing them. Passwords are never stored by the frontend.

The frontend keeps the JWT in memory only; it does not persist the token in
localStorage. “Remember me” stores only the email address. A page refresh requires
sign-in again unless the backend also establishes its own secure, HttpOnly
session cookie. The backend must enforce authorization for protected APIs; hiding
the dashboard in the browser is not a security boundary.

No backend source or User model is present in this workspace, and
`localhost:5000` was not reachable during inspection. The frontend calls the
provided API URLs but cannot create accounts until that backend is running and
implements these contracts. It intentionally does not create duplicate routes,
mock credentials, or fake successful registrations.
