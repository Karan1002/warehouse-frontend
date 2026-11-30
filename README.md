# Warehouse Management System – Frontend

This is the frontend part of my Warehouse Management System project. I built it using React, TypeScript and Vite. It connects with a Django REST Framework backend to manage warehouse locations, pallets and shuttle information.

## Project Links

- **Frontend Repository:** Add your GitHub frontend link here
- **Backend Repository:** Add your GitHub backend link here
- **Live Frontend:** Add your deployed frontend link here
- **Backend API:** Add your deployed backend link here

For more information about the project, check [DESIGN.md](DESIGN.md) and [AI_USAGE.md](AI_USAGE.md).

## Demo Accounts

The project has three user roles:

- Admin: `demo_admin`
- Auditor: `demo_auditor`
- Technician: `demo_technician`

Passwords for the hosted demo accounts are provided separately in the assignment submission.

## Technologies Used

**Frontend**
- React
- TypeScript
- Vite

**Backend**
- Python
- Django
- Django REST Framework

**Database**
- SQLite for local development
- PostgreSQL for hosted deployment

## Requirements

Before running the project, make sure you have installed:

- Node.js 20 or above
- npm
- Python 3.12 or compatible version
- Git

## Run the Project Locally

### 1. Backend Setup

Open the backend project folder in your terminal:

```bash
cd warehouse-backend
python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
venv\Scripts\Activate.ps1
```

Install the required packages:

```bash
pip install -r requirements.txt
```

Set the demo account details in PowerShell:

```powershell
$env:EVAL_ADMIN_USERNAME="demo_admin"
$env:EVAL_ADMIN_PASSWORD="your-admin-password"

$env:EVAL_AUDITOR_USERNAME="demo_auditor"
$env:EVAL_AUDITOR_PASSWORD="your-auditor-password"

$env:EVAL_TECHNICIAN_USERNAME="demo_technician"
$env:EVAL_TECHNICIAN_PASSWORD="your-technician-password"
```

Run database migrations and create demo data:

```bash
python manage.py migrate
python manage.py seed_demo
```

Start the backend:

```bash
python manage.py runserver
```

The backend will be available at:

`http://127.0.0.1:8000/`

### 2. Frontend Setup

Open another terminal and go to the frontend folder:

```bash
cd warehouse-frontend
npm install
```

Create or update the `.env` file with:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the frontend:

```bash
npm run dev
```

Open the local frontend URL shown in your terminal, usually:

`http://localhost:5173/`

## Main Features

- Login system with three different user roles.
- Warehouse map with 25 locations.
- A1 transfer point and 24 storage locations.
- Load pallets into available locations.
- Unload pallets from occupied locations.
- View pallet details.
- Shuttle status and battery information.
- Dashboard with occupancy information.
- Seven-day occupancy history.
- Automatic updates when warehouse data changes.
- Role-based access to different features.

## Testing

The backend and frontend should be tested separately.

For backend checks:

```bash
python manage.py check
python manage.py test
```

For frontend checks:

```bash
npm run build
```

If Playwright tests are configured:

```bash
npx playwright install chromium
npm test
```

Only add test results here after running the commands and checking the output.

## Current Limitations

Some parts of the project are kept simple in this version:

- Warehouse information refreshes automatically using polling.
- Shuttle movement is not simulated.
- Only one shuttle is included.
- Authentication uses browser local storage.
- The project currently focuses on the main warehouse operations.

I can improve these features in future versions by adding real-time updates, better reports and more warehouse management options.

## Conclusion

This project gave me practical experience in building a full-stack application. I worked with React, TypeScript, Django, REST APIs and database operations while developing the different warehouse features.