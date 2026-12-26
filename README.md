# Smart Food Rescue

## Save Food. Feed Lives. Change Tomorrow.

Smart Food Rescue is a MERN stack web application designed to reduce food waste by connecting food donors with NGOs and volunteers. It helps redirect surplus food to people in need through a simple digital platform.

## Problem Statement

Restaurants, hotels, and individuals often have surplus food that goes to waste, while many communities face food shortages. There is a need for a platform that connects food donors with organizations that can collect and distribute surplus food.

## Solution

Smart Food Rescue provides a centralized platform where donors can list extra food, NGOs can discover and request available donations, and donors can manage requests. The platform also tracks food expiry dates and collection status.

## Key Features

- User authentication with role-based access.
- Donor dashboard to add donations and manage requests.
- NGO dashboard to browse and request available food.
- Food availability and collection tracking.
- Donor approval and rejection of requests.
- Expiry alerts for approaching food expiry dates.
- Dashboard statistics for donations and requests.

## Technologies Used

| Technology | Purpose |
|---|---|
| MongoDB | Database |
| Express.js | Backend framework |
| React.js | Frontend |
| Node.js | Server runtime |
| Mongoose | MongoDB object modeling |
| JWT | Authentication |
| bcrypt | Password hashing |
| Axios | API communication |
| Vite | Frontend development server |

## Project Architecture

```text
smart-food-rescue/
├── client/
│   ├── public/
│   └── src/
│       ├── App.jsx
│       ├── App.css
│       ├── index.css
│       └── main.jsx
├── server/
│   ├── models/
│   │   ├── User.js
│   │   ├── Food.js
│   │   └── Request.js
│   ├── server.js
│   └── package.json
└── README.md
```

## Installation and Setup

### Prerequisites
- Node.js and npm
- MongoDB Atlas account or MongoDB installation
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Keerthi06-X/smart-food-rescue.git
cd smart-food-rescue
```

### 2. Install backend dependencies

```bash
cd server
npm install
```

### 3. Configure environment variables

Create a `.env` file inside the `server` folder.

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Never upload your `.env` file to GitHub.

### 4. Start the backend

```bash
npm run dev
```

Backend URL: `http://localhost:5000`

### 5. Install frontend dependencies

Open a second terminal:

```bash
cd smart-food-rescue/client
npm install
```

### 6. Start the frontend

```bash
npm run dev
```

Frontend URL: `http://localhost:5173`

## Testing

The following workflows have been manually tested during development:

- User registration and login.
- Food donation creation.
- Displaying available food donations.
- NGO food requests.
- Donor approval and rejection of requests.
- Marking approved donations as collected.
- Dashboard statistics.
- Food expiry alerts.
- MongoDB database connectivity.

## Code0 AI Development Tool Usage

Code0 was used as part of the development process, as required by the technical assessment.

### Activity 1: Project Security Review

Used Code0 to review the frontend, backend, authentication, database models, API routes, validation and security practices. It identified potential issues for further investigation.

### Activity 2: Request Workflow Verification

Used Code0 to investigate request creation, approval and rejection logic. It helped identify potential problems involving multiple requests and food status updates.

### Further Activities

Additional Code0 activities and their independently verified outcomes will be documented here as they are completed.

## Future Improvements

- Automated backend and frontend testing.
- Stronger server-side validation.
- Improved API security and rate limiting.
- Better handling of simultaneous food requests.
- Deployment to a cloud hosting platform.

## Project Repository

[Smart Food Rescue – GitHub](https://github.com/Keerthi06-X/smart-food-rescue)

## Author

Developed as a MERN Stack Technical Assessment Project for Frigga Cloud Labs.

---

**Together Against Food Waste.** ❤️
