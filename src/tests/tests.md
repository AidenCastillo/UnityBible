```
tests/
  auth/
    auth.login.test.ts
    auth.register.test.ts
    auth.verify.test.ts
    auth.token-security.test.ts

  users/
    users.get-current.test.ts
    users.update-profile.test.ts
    users.permissions.test.ts

  groups/
    groups.create.test.ts
    groups.get.test.ts
    groups.update.test.ts
    groups.delete.test.ts
    groups.memberships.test.ts
    groups.join-requests.test.ts

  events/
    events.create.test.ts
    events.get-range.test.ts
    events.recurrence-daily.test.ts
    events.recurrence-weekly.test.ts
    events.recurrence-monthly.test.ts
    events.recurrence-edge-cases.test.ts
    events.permissions.test.ts
    events.input-validation.test.ts

  posts/
    posts.create.test.ts
    posts.get.test.ts
    posts.delete.test.ts
    posts.permissions.test.ts

  resources/
    resources.upload.test.ts
    resources.get-folder.test.ts
    resources.navigation.test.ts
    resources.rename.test.ts
    resources.delete.test.ts
    resources.security.test.ts

  security/
    rate-limits.test.ts
    sql-injection.test.ts
    xss.test.ts
    csrf.test.ts
    auth-bypass.test.ts
    forbidden-access.test.ts
```
