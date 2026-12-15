# Worksmith API

The Express and MongoDB backend for [Worksmith](https://github.com/LeslieLopez25/react-worksmith-app?tab=readme-ov-file), a private project journal with notes, image cards, and a kanban task board.

**Live app:** https://worksmith.onrender.com
**Frontend repository:** https://github.com/LeslieLopez25/react-worksmith-app?tab=readme-ov-file

> This API runs on Render's free plan and sleeps when idle, so the first request after a quiet period can take up to a minute.

## Tech stack

- Node.js and Express
- MongoDB with Mongoose
- Authentication with JWT in an httpOnly cookie, passwords hashed with bcryptjs
- Multer and Cloudinary for image uploads
- helmet, express-rate-limit, cookie-parser, cors, and dotenv

## API

All routes are under `/api`. Routes marked **auth** need the login cookie.

### Auth

| Method | Route                | Auth | Description                                   |
| ------ | -------------------- | ---- | --------------------------------------------- |
| POST   | `/api/auth/register` |      | Create an account and log in                  |
| POST   | `/api/auth/login`    |      | Log in                                        |
| POST   | `/api/auth/logout`   |      | Log out                                       |
| GET    | `/api/auth/me`       | auth | The logged-in user, used to restore a session |

### Users

| Method | Route                         | Auth | Description                                      |
| ------ | ----------------------------- | ---- | ------------------------------------------------ |
| GET    | `/api/users/profile`          | auth | Get your profile                                 |
| PATCH  | `/api/users/profile`          | auth | Update name and email                            |
| PATCH  | `/api/users/profile/password` | auth | Change password                                  |
| PATCH  | `/api/users/profile/theme`    | auth | Save your theme                                  |
| DELETE | `/api/users/profile`          | auth | Delete your account, projects, tasks, and images |

### Projects

| Method | Route                               | Auth | Description                                 |
| ------ | ----------------------------------- | ---- | ------------------------------------------- |
| GET    | `/api/projects`                     | auth | Your published projects                     |
| GET    | `/api/projects/drafts`              | auth | Your drafts                                 |
| GET    | `/api/projects/:id`                 | auth | One project                                 |
| POST   | `/api/projects`                     | auth | Create a project or a draft                 |
| PATCH  | `/api/projects/:id`                 | auth | Update fields and notes                     |
| DELETE | `/api/projects/:id`                 | auth | Delete a project, its tasks, and its images |
| POST   | `/api/projects/:id/images`          | auth | Upload an image card (multipart)            |
| PATCH  | `/api/projects/:id/images/:imageId` | auth | Edit or replace an image card               |
| DELETE | `/api/projects/:id/images/:imageId` | auth | Delete an image card                        |
| PATCH  | `/api/projects/:id/notes/:noteId`   | auth | Edit a note                                 |
| DELETE | `/api/projects/:id/notes/:noteId`   | auth | Delete a note                               |

### Tasks

| Method | Route                           | Auth | Description           |
| ------ | ------------------------------- | ---- | --------------------- |
| GET    | `/api/tasks/project/:projectId` | auth | Tasks for a project   |
| POST   | `/api/tasks/project/:projectId` | auth | Create a task         |
| PATCH  | `/api/tasks/:taskId`            | auth | Update or move a task |
| DELETE | `/api/tasks/:taskId`            | auth | Delete a task         |

## Security notes

- Every project and task query filters by the logged-in user, and update routes accept only a whitelist of fields.
- The auth cookie is `httpOnly`, `SameSite=Lax`, and `Secure` in production.
- Login returns the same `401` message for an unknown email and a wrong password.
- Login and register are limited to 20 requests per 15 minutes per IP, and the rest of the API to 600.
- Error responses are generic, and details are logged on the server only.
- `helmet` sets security headers.
- Uploads are limited to JPG and PNG files up to 5MB.

## Deployment

This API runs as a Render Web Service (build `npm install`, start `npm start`). In production, also set:

```
NODE_ENV=production
TRUST_PROXY_HOPS=3
```

- `NODE_ENV=production` turns on the `Secure` cookie flag and the proxy setting.
- `TRUST_PROXY_HOPS` is the number of proxies between a visitor and the server, so rate limiting sees each visitor's real IP. On Render it is 3, which I measured with a temporary endpoint rather than guessing.
- Use a separate database and a separate `JWT_SECRET` from your local ones. Don't set `PORT`, because Render provides it.

The frontend is a Render Static Site that rewrites `/api/*` to this service, so the browser only sees one address.

## Devlog

I kept a developer log while building this. See `DEVLOG.md`.

## License

This project is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.
