# Unity Bible Rest API

This is the documentation for the Unity Bible Rest API. If there are any questions or concerns, please contact.

If a endpoint is missing or has incorrect information, create an issue in the GitHub repository or update the documentation and submit a pull request.

## Endpoints

All endpoints are prefixed with `/api` and require authentication via a Bearer token in the `Authorization` header.

API tokens will be provided to you upon request. Please contact for more information.

### Users

- `GET /api/users`: Retrieve a list of users.
    - Query Parameters:
        - `user`: Filter users by username (optional).
        - `page`: The page number for pagination (optional).
        - `limit`: The number of users to return per page (optional).
- `POST /api/register`: Create a new user.
    - Request Body:
        - `username`: The username of the new user (required).
        - `email`: The email address of the new user (required).
        - `password`: The password for the new user (required).
- `POST /api/users`: Update an existing user.
    - Request Body:
        - `username`: The new username for the user (optional).
        - `email`: The new email address for the user (optional).
        - `password`: The new password for the user (optional).
        - `church_name`: The new church name for the user (optional).
- `DELETE /api/users`: Delete a user.
    - Request Body:
        - `username`: The username of the user to delete (required).
        - `password`: The password of the user to delete (required).

### Groups

- `GET /api/groups`: Retrieve a list of groups.
    - Query Parameters:
        - `group`: Filter groups by name (optional).
        - `page`: The page number for pagination (optional).
        - `limit`: The number of groups to return per page (optional).
- `POST /api/groups`: Create a new group.
    - Request Body:
        - `group_name`: The name of the new group (required).
        - `description`: A description of the new group (optional).
        - `members`: A list of usernames to add as members of the new group (optional).
- `PUT /api/groups`: Update an existing group.
    - Request Body:
        - `group_name`: The new name for the group (optional).
        - `description`: The new description for the group (optional).
        - `members`: A list of usernames to add or remove from the group (optional).
- `DELETE /api/groups`: Delete a group.
    - Request Body:
        - `group_id`: The ID of the group to delete (required).
        - `password`: The password of the user requesting the deletion (required).
- `Get /api/groups/{group_id}/members`: Retrieve a list of members in a specific group.
    - Path Parameters:
        - `group_id`: The ID of the group (required).
    - Query Parameters:
        - `page`: The page number for pagination (optional).
        - `limit`: The number of members to return per page (optional).
- `POST /api/groups/{group_id}/members`: Add a member to a specific group.
    - Path Parameters:
        - `group_id`: The ID of the group (required).
    - Request Body:
        - `userId`: The ID of the member to add (required).
        - `role`: The role of the member in the group, either "admin" or "member" (required).
- `PATCH /api/groups/{group_id}/members`: Update a member's role in a specific group.
    - Path Parameters:
        - `group_id`: The ID of the group (required).
    - Request Body:
        - `userId`: The ID of the member to update (required).
        - `role`: The new role of the member in the group, either "admin" or "member" (required).
- `DELETE /api/groups/{group_id}/members`: Remove a member from a specific group.
    - Path Parameters:
        - `group_id`: The ID of the group (required).
    - Request Body:
        - `userId`: The ID of the member to remove (required).
- `GET /api/groups/{group_id}/posts`: Retrieve a list of posts in a specific group.
    - Path Parameters:
        - `group_id`: The ID of the group (required).
    - Query Parameters:
        - `page`: The page number for pagination (optional).
        - `limit`: The number of posts to return per page (optional).
        - `start_date`: Filter posts sent after this date (optional).
        - `end_date`: Filter posts sent before this date (optional).
        - `sender`: Filter posts sent by a specific user (optional).
- `POST /api/groups/{group_id}/posts`: Send a post to a specific group.
    - Path Parameters:
        - `group_id`: The ID of the group (required).
    - Request Body:
        - `content`: The content of the post (required).
- `DELETE /api/groups/{group_id}/posts`: Delete a post from a specific group. Must be the sender of the post or an admin of the group.
    - Path Parameters:
        - `group_id`: The ID of the group (required).
    - Request Body:
        - `post_id`: The ID of the post to delete (required).
- A post may include a `poll` object when created with `POST /api/groups/{group_id}/posts`: `{ "question": "...", "options": ["...", "..."] }`. Polls support 2–6 distinct options.
- `POST /api/groups/{group_id}/posts/{post_id}/poll`: Vote in a group post poll using `{ "optionIndex": 0 }`. A member may change their vote; each member has one current vote per poll. The posts endpoint includes poll vote totals and the current member's selection.
- `GET /api/groups/{group_id}/commentary`: Retrieve commentary shared with a group for a Bible chapter or verse.
    - Path Parameters:
        - `group_id`: The ID of the group (required; the caller must be a group member).
    - Query Parameters:
        - `book`: Bible book name (required).
        - `chapter`: Chapter number (required).
        - `verse`: Optional verse number; entries spanning that verse are returned.
- `POST /api/groups/{group_id}/commentary`: Share a Markdown note with the group.
    - Query Parameters:
        - `book`: Bible book name (required).
        - `chapter`: Chapter number (required).
    - Request Body:
        - `text`: Markdown note (required; up to 20,000 characters).
        - `startVerse`: First verse in the inclusive passage range (required).
        - `endVerse`: Last verse in the inclusive passage range (required).
    - Notes can link to internal pages or passages using Markdown links, for example `[John 3:16](/bible?book=John&chapter=3&verse=16)`.
    - The author or a group admin can edit a note with `PATCH /api/groups/{group_id}/commentary` using `{ "id": "<note-id>", "text": "...", "startVerse": 1, "endVerse": 2 }`, or remove one with `DELETE` using `{ "id": "<note-id>" }`.
    - Bible links written as `/bible?...` open inside the current group Bible when the note is viewed from a group.

The one-time PostgreSQL range constraint and lookup index are in `docs/migrations/20261230_commentary_verse_ranges.sql`.
Poll columns and vote storage are in `docs/migrations/20261230_group_post_polls.sql`.
