# Unity Bible Rest API

This is the documentation for the Unity Bible Rest API.

## Endpoints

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
        - `group_name`: The name of the group to delete (required).
        - `password`: The password of the user requesting the deletion (required).
- `Get /api/groups/{group_name}/members`: Retrieve a list of members in a specific group.
    - Path Parameters:
        - `group_name`: The name of the group (required).
    - Query Parameters:
        - `page`: The page number for pagination (optional).
        - `limit`: The number of members to return per page (optional).
- `POST /api/groups/{group_name}/members`: Add a member to a specific group.
    - Path Parameters:
        - `group_name`: The name of the group (required).
    - Request Body:
        - `username`: The username of the member to add (required).
- `DELETE /api/groups/{group_name}/members`: Remove a member from a specific group.
    - Path Parameters:
        - `group_name`: The name of the group (required).
    - Request Body:
        - `username`: The username of the member to remove (required).
- `GET /api/groups/{group_name}/posts`: Retrieve a list of posts in a specific group.
    - Path Parameters:
        - `group_name`: The name of the group (required).
    - Query Parameters:
        - `page`: The page number for pagination (optional).
        - `limit`: The number of posts to return per page (optional).
        - `start_date`: Filter posts sent after this date (optional).
        - `end_date`: Filter posts sent before this date (optional).
        - `sender`: Filter posts sent by a specific user (optional).
- `POST /api/groups/{group_name}/posts`: Send a post to a specific group.
    - Path Parameters:
        - `group_name`: The name of the group (required).
    - Request Body:
        - `display_name`: The username of the sender (required).
        - `content`: The content of the post (required).
- `DELETE /api/groups/{group_name}/posts`: Delete a post from a specific group.
    - Path Parameters:
        - `group_name`: The name of the group (required).
    - Request Body:
        - `id`: The ID of the post to delete (required).
