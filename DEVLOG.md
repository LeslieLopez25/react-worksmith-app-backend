# Worksmith — Developer Log

A personal devlog documenting the building process of Worksmith, an all-in-one project documentation tool for developers, designers, animators, and creators of any kind.

---

## April 29, 2026

### Project Kickoff

Started this project as a simple private blog for tracking coding projects. Over the course of planning, the scope evolved into something broader — a full-stack project documentation tool for anyone who needs to track their work, progress, and ideas in one place.

---

### Backend Setup

Initialized the backend with the following stack:

- **Runtime:** Node.js
- **Framework:** Express
- **Database:** MongoDB with Mongoose
- **Authentication:** JWT + bcryptjs + cookie-parser
- **File Uploads:** Multer
- **Environment Variables:** dotenv

---

### Models Created

#### **user.js**

Fields: name, email, password, role, timestamps

Key decisions:

- email set to lowercase: true and trim: true to prevent duplicate account issues
- role enum set to ["user", "admin"] with default of "user" for future admin functionality
- Used Mongoose timestamps: true option instead of manually defining createdAt
- Pre-save hook added to hash passwords with bcrypt before saving
- comparePassword method added to the schema for use during login

**Bugs fixed:**

- Missing const on SALT_WORK_FACTOR — was creating an implicit global
- Mixed ES module import with CommonJS module.exports — standardized to ES modules
- Pre-save hook was using callback style mixed with async/await — refactored to pure async
- bcrypt.genSalt() was being called instead of bcrypt.hash() for the password
- In newer versions of Mongoose, pre-save hook no longer accepts next as a parameter the same way — removed next entirely and used throw err instead
- Missing await on bcrypt.compare() in comparePassword method

## November 20, 2026

- Added a `theme` field with the values `worksmithLight` and `worksmithDark`.
- It deliberately has no default. An account that has never saved a theme keeps whatever theme its browser already has until the first time the toggle is used, instead of being forced to light.

---

#### **project.js**

Fields: user (ref), title, description, images, notes, status, timestamps

Key decisions:

- status enum set to ["idea", "in-progress", "on-hold", "completed", "archived"]
- images stored as an array of objects with url and filename
- notes stored as an embedded array with content and createdAt
- user field references the User model via ObjectId

## October 24, 2026

- Added isDraft and projectType in project.js

## October 27, 2026

- Updated project schema to have description added to it.

## November 12, 2026

- Added `publicId` to each image in the images array so the file can be removed from Cloudinary when an image card is replaced or deleted.

## November 20, 2026

- No schema change was needed for the rich-text editor. The description is now stored as an HTML string (for example `<p>Hello <strong>world</strong></p>`) in the existing `description` field. Older plain-text descriptions still work because plain text is valid in the same field.

---

#### **task.js**

Fields: title, description, status, project (ref), user (ref), timestamps

Key decisions:

- Added to support a kanban-style board within each project
- status enum set to ["todo", "in-progress", "completed", "revise", "later-plan"] to map to kanban columns on the frontend
- Both project and user are required references via ObjectId
- Project status and task status serve different purposes — project status tracks the overall project state, task status tracks individual task progress within the kanban board

**Bugs fixed:**

- timestamps: true was inside the schema fields object instead of the options object and was capitalized — moved to second argument as { timestamps: true }

## November 4, 2026

- Added urgency and taskType to task schema.

---

### Controllers Created

#### **authController.js**

Functions: register, loginUser, logoutUser

Key decisions:

- register checks for existing user by email only — not name or password
- Passwords are never returned in responses
- JWT token is signed on login and stored in an httpOnly cookie
- Cookie is cleared on logout using res.clearCookie()

## October 17, 2026

- Added getMe route.

## October 22, 2026

- Updated authController to return the user data and set the cookie.

**Bugs fixed:**

- Missing import statements for bcrypt and jwt
- Duplicate user check was querying by name, email, and password — changed to email only
- Was checking !User (the model) instead of !user (the query result) in login
- No response was being sent after setting the cookie in login — added res.status(200).json()
- Clearcookie was lowercase — corrected to clearCookie
- JWT_EXPIRE typo in authController.js didn't match JWT_EXPIRES in .env — added the missing S

## November 20, 2026

- loginUser and register now include `theme` in the user object they return, so the saved theme can be applied as soon as someone logs in.
- getMe needed no change because it already returns the whole user, so the theme comes back on every refresh check too.

## December 4, 2026

- Login now returns the same 401 and the same message ("Invalid email or password") for an unknown email and for a wrong password. Before, an unknown email said "User not found", which told anyone which emails had accounts.
- The auth cookie is now set and cleared through the cookie helpers.

**Bugs fixed:**

- After changing the message, the unknown-email branch still returned a 400 while the wrong-password branch returned a 401. The status code alone would still reveal which emails exist, so both are 401 now

---

#### **userController.js**

Functions: getUser, updateUser, updatePassword, deleteUser

Key decisions:

- .select("-password") used on all queries that return user data
- updatePassword uses user.save() instead of findByIdAndUpdate to ensure the pre-save hash hook runs
- deleteUser clears the auth cookie after deleting the account

## November 20, 2026

- Added updateTheme. It only accepts one of the two theme names, saves it with `runValidators: true`, and returns the user without the password.
- It is a separate function from updateUser so a name or email update can never change the theme by accident.

## December 2, 2026

- deleteUser now removes everything the user owns, not just the user document. Before this, deleting an account left their projects, tasks, and Cloudinary images behind, even though the Profile page says they are permanently deleted.
- The order matters. It collects the image `publicId` values from the user's projects first (they are gone once the projects are deleted), then deletes the tasks, then the projects, and deletes the user last. If something fails partway through, the account still exists and the person can simply try again.
- The Cloudinary images are removed in the background after the response is ready, and the auth cookie is cleared.

**Bugs fixed:**

- The first version threw "Project is not defined" because the `Project` model was not imported in the controller. Nothing was deleted by that attempt, since the error came before any delete.

## December 4, 2026

- deleteUser clears the cookie with clearCookieOptions so the options match how it was set.

---

#### **projectController.js**

Functions: createProject, getAllProjects, getProjectById, updateProject, deleteProject

Key decisions:

- All queries filter by both \_id and user to ensure users can only access their own projects
- findOneAndUpdate used instead of findByIdAndUpdate to allow filtering by both \_id and user
- populate("user", "name email") used to return user info with project data

## October 24, 2026

- Added filter for drafts in the controller to only return non-draft projects.

## October 24, 2026

- Updated projectController by adding projectType, status, and isDraft to createProject function.

## November 9, 2026

- Created a function to upload the image adding all its logic.

**Bugs fixed:**

- populate() was being passed a filter object instead of a field name string — Mongoose was interpreting it as a callback, causing next is not a function error
- findByIdAndDelete changed to findOneAndDelete to support filtering by both \_id and user

## November 12, 2026

- Added updateProjectImage, deleteProjectImage, updateProjectNote, and deleteProjectNote.
- Each one finds the project by `_id` and `user`, then finds the image or note with `.id()` and removes it with `.pull()`, so only that one item is changed.
- updateProjectImage changes the title and description, and can optionally replace the image. A replacement is uploaded to Cloudinary, and the old file is deleted only after the save succeeds.
- deleteProjectImage removes the card and its Cloudinary file using `publicId`.
- updateProjectNote only changes the content, so the note keeps its original timestamp.
- Added two small helpers, findOwnedProject and removeTempFile, to keep the new functions short.
- addProjectImage now saves the Cloudinary `publicId` along with the url, title, and description.

**Security fixes:**

- getProjectById now filters by `user` as well as `_id`. Before, any logged-in user could open another user's project if they had its ID.
- getProjectById checks that the ID is valid and returns a generic error message instead of the raw Mongoose message.
- updateProject now only accepts title, description, status, projectType, isDraft, and notes instead of passing `req.body` straight through. Images are only changed through the image routes. Passing everything through would have let a user overwrite fields like `user` or an image's `publicId`.
- Added `runValidators: true` to updateProject so the status and project type enums are enforced on updates.

**Bugs fixed:**

- Forgot to import `mongoose` in the controller. getProjectById threw a ReferenceError, the 500 response was hidden behind the frontend's "Project not found" message, and every project failed to load.

## November 14, 2026

- Added getDraftProjects. It returns the logged-in user's projects where `isDraft` is true, newest edited first.
- getAllProjects still only returns non-drafts, so a draft stays off the home page until it is published.
- Publishing a draft needed no new backend code. updateProject already accepts `isDraft` in its whitelist, so the frontend just sends `{ isDraft: false }`.

## December 2, 2026

- deleteProject now also deletes the project's tasks and its Cloudinary images. `findOneAndDelete` returns the deleted document, so the image IDs are still available after the project is gone.

---

#### **taskController.js**

Functions: createTask, getTasksByProject, updateTask, deleteTask

Key decisions:

- Only title is required on task creation — description is optional and status defaults to "todo"
- Tasks are scoped to both a project and a user for security
- populate("project", "title") used to return project title with task data

**Bugs fixed:**

- populate() was being passed a filter object instead of a field name string — same issue as project controller
- tasks.length === 0 used instead of !tasks since find() always returns an array
- id used instead of \_id in update and delete queries — MongoDB uses \_id
- Duplicate import of Task model — removed the lowercase duplicate
- During testing, user ID was accidentally used instead of project ID in the URL — fixed by using the correct project ID

## November 12, 2026

- createTask now checks that the project in the URL belongs to the logged-in user before creating the task.
- updateTask now only accepts title, description, status, urgency, and taskType, with `runValidators: true`, so a user can't change a task's `project` or `user`.
- getTasksByProject no longer returns a 404 when a project has no tasks. An empty board isn't an error, and it was showing a red toast every time an empty board was opened.

## November 4, 2026

- Added urgency and taskType to create task and removed !description only having !title as it is checked in the frontend.

---

### Middleware Created

#### **authMiddleware.js**

Exports: authMiddleware, adminOnly

- authMiddleware reads the JWT from req.cookies.token, verifies it, and attaches the user to req.user
- adminOnly checks req.user.role === "admin" — used after authMiddleware for admin-only routes
- Originally named protect, renamed to authMiddleware for clarity

#### **uploadMiddleware.js**

Exports: upload (default)

- Uses Multer diskStorage to save files to the uploads/ folder
- Files are named with Date.now() + random suffix to prevent collisions
- Allowed file types: image/jpeg, image/png, image/jpg
- File size limit: 5MB

## November 9, 2026

- Replaced the filename function.

**Bugs fixed:**

- Duplicate filename field in diskStorage config — kept only one
- file.filename referenced before it exists — changed to file.originalname
- cb was being called twice in fileFilter — the error callback was always running even for valid files

## November 12, 2026

- The filename function now keeps the original file extension using `path.extname`. Before, names looked like `photo.png-1730...` with the extension in the middle.

## November 10, 2026

- Set it up so that the uploads folder at startup.

## December 11, 2026

- The `uploads/` folder is now created at startup with `fs.mkdirSync("uploads", { recursive: true })`. Render's disk starts empty on every deploy, so a missing folder would have made the first image upload fail.

#### **rateLimiters.js**

## December 4, 2026

- Created authLimiter, which allows 20 requests per 15 minutes per IP and is used on login and register only. `/me` runs on every page load and logout is harmless, so neither is limited.
- Created apiLimiter, a general backstop of 600 requests per 15 minutes per IP across `/api`.
- Both return a 429 with a JSON message that the toast on the frontend can show.
- The counters live in the server's memory, so restarting the backend resets them.

---

### Utils Created

#### **cloudinary.js**

- Configured the Cloudinary v2 SDK with the cloud name, API key, and API secret from the environment variables.
- Added `import "dotenv/config"` at the top of the file. Imports run before `dotenv.config()` in server.js, so without it all three values were undefined.

**Bugs fixed:**

- Mixed ES module `import` with CommonJS `module.exports` — standardized to ES modules.
- Imported the default `cloudinary` instead of `v2`.

## December 2, 2026

- Added deleteImages, which removes images from Cloudinary by their `publicId`.
- It skips empty IDs and sends them in batches of 100, which is the most the Cloudinary API accepts per request.
- It catches and logs its own errors, so a Cloudinary problem never blocks deleting a project or an account.

#### **serverError.js**

## December 4, 2026

- Created serverError(res, error), one place for error responses, so raw error text never reaches the browser.
- A Mongoose ValidationError returns a 400 with the first field message, a duplicate key error returns a 409 with "That value is already in use.", and a CastError returns a 400.
- Anything else is logged on the server and returns a 500 with a generic message.
- Replaced every `res.status(500).json({ message: error.message })` in the four controllers using a regex find and replace in VS Code.

---

#### **cookies.js**

## December 4, 2026

- Created authCookieOptions() and clearCookieOptions() so the auth cookie is defined in one place and used by login, register, logout, and deleteUser.
- The cookie is `httpOnly`, `sameSite: "lax"`, lasts one day, and is `secure` only when `NODE_ENV` is production, so local development over `http://localhost` still works.
- They are functions instead of constants because values read at import time would run before dotenv loads.
- Clearing a cookie needs the same options as setting it, so clearCookieOptions is the same object without `maxAge`.

---

### Routes Created

- authRoutes.js
- userRoutes.js
- projectRoutes.js
- taskRoutes.js

## November 9, 2026

- Added addProjectImage route with the other existing routes.

## November 12, 2026

- Added `PATCH /api/projects/:id/images/:imageId` and `DELETE /api/projects/:id/images/:imageId`.
- Added `PATCH /api/projects/:id/notes/:noteId` and `DELETE /api/projects/:id/notes/:noteId`.
- Moved the Multer wrapper into one reusable function, uploadSingleImage, used by both the upload and the edit image routes. It turns Multer errors (wrong file type, file over 5MB) into a JSON message so the toast on the frontend can show it, instead of Express sending back an HTML error page.

## November 14, 2026

- Added `GET /api/projects/drafts`.
- It has to be registered above `GET /api/projects/:id`. If it comes after, Express treats "drafts" as a project ID and the response is "Project not found".

## November 20, 2026

- Added `PATCH /api/users/profile/theme` to userRoutes.js.

---

### Server Setup (server.js)

- Express app initialized with express.json(), express.urlencoded(), and cookieParser() middleware
- CORS configured with credentials: true and origin set to FRONTEND_URL env variable
- MongoDB connected via Mongoose using MONGO_URI env variable
- All routes mounted under /api prefix
- Server runs on PORT env variable with fallback to 7000
- setServers from node:dns/promises added as a workaround for a known DNS bug

**Bugs fixed:**

- Route imports named incorrectly — imported as user, auth, etc. but used as userRoutes, authRoutes in app.use() causing reference errors
- cookieParser() was missing — auth middleware reads req.cookies.token and without it the token was always undefined
- Was importing controllers directly instead of route files
- Was using app.get() and app.put() instead of app.use() for mounting routers

## December 4, 2026

- Added `helmet()` right after the app is created, so every response gets the standard security headers and the `X-Powered-By` header is removed.
- Added `app.set("trust proxy", 1)` in production only. CloudFront will be the single proxy in front of the server, so the real client IP comes from `X-Forwarded-For`. Without this, every visitor would look like the same IP and share one rate limit.
- Added apiLimiter on `/api`, registered before the route mounts.

## December 10, 2026

- Made the proxy setting adjustable.

## December 11, 2026

- `trust proxy` now reads the number of proxy hops from a `TRUST_PROXY_HOPS` environment variable (default 1) in production, instead of a fixed value. Render puts several proxy layers in front of the app, so the right number was measured instead of guessed.
- Measured it with a temporary `/api/ip` endpoint that returned `req.ip` and the `X-Forwarded-For` header. The header had three addresses: the visitor, a middle address (probably the CDN layer), and Render's internal address. With the default of 1, `req.ip` was Render's internal address, which would have made every visitor share one rate limit. With 3, `req.ip` is the visitor's real IP. The count was the same going straight to the backend and going through the static site, so `TRUST_PROXY_HOPS=3`.
- A number is safer than `true`, because a client can send its own `X-Forwarded-For` header and `true` would trust the leftmost entry. The temporary endpoint was removed after the test.

---

### API Testing

All routes tested using **Thunder Client** in VS Code.

- Auth Routes
- User Routes
- Project Routes
- Task Routes

## November 12, 2026

- Tested the new image and note routes through the frontend: edit title and description, replace an image, delete an image card, edit a note, delete a note.
- Confirmed in the Cloudinary media library that replaced and deleted images are removed from the `worksmith` folder and that no leftover files stay in `uploads/`.

## November 14, 2026

- Tested the drafts flow through the frontend: Save as Draft keeps the project off the home page and lists it on the Drafts page, Publish moves it to the home page, and Delete removes it.

## November 22, 2026

- Tested theme persistence through the frontend: switching themes returns a 200 with the theme in the response, the theme shows up on the user document in Atlas, and it is returned again on login and on the refresh check.

## December 3, 2026

- Tested deleting a project with tasks and images: the tasks were gone from the `tasks` collection in Atlas and the images were gone from the `worksmith` folder in Cloudinary.
- Tested deleting an account with a project, tasks, and images: the user, projects, and tasks were all removed from Atlas, the images were removed from Cloudinary, the person was logged out, and a second account's data was untouched.

## December 5, 2026

- Tested a profile email change to one already in use: the toast shows "That value is already in use."
- Tested login with an unknown email and with a real email and a wrong password: both return a 401 with "Invalid email or password".
- Tested the rate limiter in Postman's collection runner with 21 login requests: the first ones returned 401 and the rest returned 429 with the "Too many requests" message.

## December 7, 2026

- Confirmed the `helmet` headers (`Strict-Transport-Security`, `X-Frame-Options`, `Referrer-Policy`) on responses in both the browser and Postman.
- Did a normal pass through login, projects, tasks, and logout. The `token` cookie is HttpOnly, SameSite Lax, and not Secure locally, it disappears on logout, and refreshing keeps the user logged in with the new JWT secret.

---

### Environment Variables Required

```
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=yourlongrandomunguessablestring
JWT_EXPIRES=1d
FRONTEND_URL=http://localhost:5173
PORT=7000
```

## November 12, 2026

- Added the Cloudinary values:

```
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_SECRET_KEY=your_api_secret
```

## December 4, 2026

- Added `NODE_ENV=production` for the server only. It turns on the `secure` cookie flag and `trust proxy`, and is not set locally.
- Replaced the development `JWT_SECRET` with a long random one generated with Node's `crypto.randomBytes(64)`. The production server gets its own, different secret, and neither is ever committed to git.
- Checked that `.env` and `node_modules` are in `.gitignore`, and that `uploads/` is ignored but kept in git with a `.gitkeep`.

## December 11, 2026

- Render needs these on the web service: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES`, `FRONTEND_URL`, the three `CLOUDINARY_` values, and `TRUST_PROXY_HOPS=3`. `PORT` is left out because Render sets its own.
- `MONGO_URI` points at a separate `worksmith_prod` database, so test data from local development never mixes with the live data.
- The production `JWT_SECRET` is a different value from the local one and only exists in Render.
- `FRONTEND_URL` is the address of the static site.

---

## August 23, 2026

#### **task.js**

- Added 2 more fields to the task schema; urgency and taskType.
- These 2 new fields will be for the task board on the frontend so that you can add tags showing the level of urgency for your task board items and tags to indicate showing what kind of task it is.

---

## September 9, 2026

#### **task.js**

- Added "blocked" to task schema in the enum as another category was added in the frontend.

---

## October 17, 2026

#### **authRoutes.js**

- Added getMe to authRoutes file.

---

### Deployment (Render)

## December 11, 2026

- Deployed the backend as a Render Web Service from the backend GitHub repository: Node runtime, build command `npm install`, start command `npm start`, Free instance, health check path `/`, auto deploy on every push.
- MongoDB Atlas network access was updated so Render can connect.
- Checked the live service: `/` returns "Worksmith API is running", `/api/auth/me` without a cookie returns the 401 JSON message, and the `/api/ip` test endpoint worked.

## December 12, 2026

**Testing:**

- Tested the live site end to end: register, the cookie flags, refreshing on a deep link, creating a project, adding a note, uploading an image, dragging a task, changing the theme, and deleting the test account. The data was gone from the `worksmith_prod` database afterward.
