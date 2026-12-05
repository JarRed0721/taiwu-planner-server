# Design

UML class diagram of the Taiwu Build Planner data model (PostgreSQL through Prisma).

```mermaid
classDiagram
    direction LR

    class Role {
        <<enumeration>>
        USER
        ADMIN
    }

    class User {
        +Int id
        +String username
        +String passwordHash
        +String email
        +String phone
        +String displayName
        +Role role
        +Boolean isBanned
        +DateTime createdAt
    }

    class UserProfile {
        +Int userId
        +String bio
    }

    class AdminProfile {
        +Int userId
        +DateTime adminSince
        +String moderationNotes
    }

    class Build {
        +Int id
        +Int ownerId
        +String title
        +String description
        +Json baseStats
        +DateTime createdAt
        +DateTime updatedAt
    }

    class BuildItem {
        +Int id
        +Int buildId
        +String itemRef
        +String slot
    }

    class GameItem {
        +String itemRef
        +String kind
        +String name
        +DateTime cachedAt
    }

    class SavedBuild {
        +Int userId
        +Int buildId
        +DateTime savedAt
    }

    class FavoriteItem {
        +Int userId
        +String itemRef
        +DateTime createdAt
    }

    User --> Role
    User "1" *-- "0..1" UserProfile : USER role
    User "1" *-- "0..1" AdminProfile : ADMIN role
    User "1" --> "*" Build : owns
    Build "1" *-- "*" BuildItem : contains
    GameItem "1" <-- "*" BuildItem : refers to
    User "1" --> "*" SavedBuild : saves
    Build "1" <-- "*" SavedBuild : saved as
    User "1" --> "*" FavoriteItem : favorites
    GameItem "1" <-- "*" FavoriteItem : refers to
```

## Relationships

| Relationship | Type | Table |
|---|---|---|
| User owns Builds | one-to-many | `builds.owner_id` |
| User has a UserProfile or an AdminProfile | one-to-one, per role | `user_profiles`, `admin_profiles` |
| Builds use game items (skills, weapons, armor, accessories) | many-to-many | `build_items` |
| Users save other users' Builds | many-to-many | `saved_builds` |
| Users favorite game items | many-to-many | `favorite_items` |

## Notes

- Domain models: Build, BuildItem and GameItem. User models: UserProfile and AdminProfile.
- Game items come from the remote Taiwu data API. `item_ref` is the data API id; `game_items` caches the name and kind locally.
- Deleting a user deletes their profile, builds, saved builds and favorites. Deleting a build deletes its items and saves.
