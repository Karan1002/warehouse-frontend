# Design Notes

## About the Project

This project is a warehouse management system for managing pallets and storage locations.

I have used a 5x5 grid for the warehouse, with locations from A1 to E5. A1 is kept as the transfer point, so pallets are stored only in the remaining 24 locations. Each storage location can hold one pallet at a time.

There are two main operations in the system:

- Loading a pallet into an available location.
- Unloading a pallet from its current location.

For now, these operations happen directly in the system. I have also added one shuttle to show its status and battery level.

## Technologies Used

- React and TypeScript for the frontend.
- Django REST Framework for the backend.
- SQLite for local database storage.
- PostgreSQL for hosted deployment.

The frontend sends requests to the Django API to get and update warehouse information.

## How the System Works

I divided the application into different sections:

- **Warehouse Map:** Shows all 25 locations and their current status.
- **Pallet Management:** Displays pallet details and handles loading and unloading.
- **Dashboard:** Shows occupied and available locations with occupancy history.
- **Shuttle:** Displays shuttle status and battery percentage.
- **User Management:** Allows the admin to manage other users.

## User Roles

I added three types of users:

| Role | Access |
|---|---|
| Admin | Can access all main features and manage users |
| Auditor | Can view warehouse information and dashboard |
| Technician | Can view the warehouse and load or unload pallets |

I used permissions in Django so that users can only perform actions allowed for their role.

## Some Rules I Added

While working on the project, I added a few checks to avoid incorrect entries:

- A1 cannot be used for pallet storage.
- Two pallets cannot be stored in the same location.
- Pallet number and barcode cannot be duplicated among active pallets.
- Quantity cannot be zero or negative.
- An empty location cannot be unloaded.
- Users without permission cannot perform loading or unloading.

I also added confirmation before unloading a pallet to avoid accidental clicks.

## Dashboard and Updates

The dashboard shows how many storage locations are occupied and how many are free.

I also added a seven-day occupancy chart using sample data for demonstration.

The warehouse map refreshes automatically every few seconds, so users do not need to reload the page after every change.

## A Few Things I Kept Simple

Since this is an assignment project, I kept some parts simple:

- I used automatic polling instead of WebSockets.
- Only one shuttle is available.
- Shuttle movement is not simulated.
- Loading and unloading are treated as instant operations.

These can be improved later if the project is extended.

## What I Would Like to Improve

There are still some things I would like to add in the future, such as better reports, Excel export, real-time updates, and more detailed shuttle movement.

While building this project, I got practical experience with React, Django, APIs, database operations, and user authentication. I also learned how the frontend and backend work together in a full-stack application.