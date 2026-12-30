# Groups

UnityBible allows users to create and join groups for collaborative study and discussion. Groups can be public or private, and members can share resources, participate in discussions, and track their progress together.

## Features

- **Group Creation**: Users can create new groups and set their visibility (public or private).
- **Joining Groups**: Users can join existing groups using a unique `Group Code` or by searching for public groups.
- **Shared Bible**: Groups can have a shared Bible for collaborative study, allowing members to read and discuss passages together. Members can also highlight verses, add notes, and share insights within the group.
- **Group Prayer Requests**: Members can post prayer requests within the group for others to see and respond to.
- **Group Discussions**: Members can engage in discussions related to the group's focus, share insights, and ask questions.
- **Calendar and Events**: Groups can schedule events, such as study sessions or prayer meetings, and members can RSVP to these events.
- **Resource Sharing**: Members can download shared PDFs and view Markdown files in the browser. Group leaders (admins) can upload PDFs or Markdown, create and edit Markdown documents, organize resources into folders, rename resources, and delete them.

Resource files are stored with their group metadata in the configured database. Apply `docs/migrations/20261230_group_resources.sql` before using the resource browser.
PDF uploads are limited to 15 MB, and Markdown uploads and documents are limited to 2 MB.

## Group Management

### Creating a Group

To create a group, go to the "Groups" section and click "Create Group". Fill in the required information and click "Create". Each group will have a unique ID and a unique `Group Code` that can be shared with others to join the group.

### Joining a Group

To join a group, you can use the `Group Code` provided by the group creator and enter it in the "Join Group" section.

When a user enters a `Group Code`, the system will verify the code and create a `join request` for the user. The group creator and admins will receive a notification of the join request and can approve or deny it. Once approved, the user will become a member of the group and gain access to its resources and discussions.

TODO: Public groups can also be joined without a code, while private groups require the code for access.

### Leaving a Group

Members can leave a group at any time by clicking the "Leave Group" button in the group settings. Once a member leaves a group, they will no longer have access to the group's resources and discussions. They can rejoin the group later if they have the `Group Code` or if the group is public.

Group creators can also remove members from their groups if necessary.

Group creators are not allowed to leave their own groups. If a group creator wishes to leave, they must first transfer ownership of the group to another member or delete the group entirely.

### Group Management

Creators and admins have the ability to manage their groups, including approving or denying join requests, removing members, and editing group information. They can also promote other members to admin status to help manage the group.

### Group Codes

A `Group Code` is a unique identifier for each group that allows users to join the group. Creators are allowed to create a custom `Group Code` for their group, or they can use the system-generated code. The `Group Code` can be shared with others to allow them to join the group.
