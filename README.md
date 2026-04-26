# NextCut ✂️

NextCut is a modern, premium salon booking platform designed to eliminate waiting times and streamline the grooming experience. It provides a seamless interface for customers to book services and a powerful dashboard for salon owners to manage their business.

## 🚀 Features

### For Customers
- **Service Discovery**: Browse local salons and their service offerings.
- **Service-Level Ratings**: View ratings for specific services (haircuts, shaves, etc.) before booking.
- **Flexible Booking**: Select multiple services, choose your preferred barber, and pick an available time slot.
- **Live Queue Tracking**: Track your position in the queue in real-time.
- **Instant Cancellation**: Cancel bookings if made by mistake or plans change.
- **Feedback System**: Rate services after completion to help others and improve quality.
- **Deferred Login**: Browse and select services before being asked to log in.

### For Salon Owners
- **Performance Dashboard**: Real-time stats on daily, monthly, and total earnings.
- **Live Queue Management**: View and manage current appointments.
- **Service & Barber Management**: Easily add, update, or remove services and manage barber schedules.
- **Earning Trends**: Visual representations of income over time.
- **Global Ratings**: Monitor customer satisfaction across all managed salons.

## 🛠️ Tech Stack

- **Frontend**: React (Vite), Framer Motion, Lucide React, Tailwind CSS.
- **Backend**: Node.js, Express, MongoDB (Mongoose), JWT Authentication.
- **Styling**: Modern, premium UI with Glassmorphism and dark mode support.
- **Currency**: Indian Rupee (₹) optimized for the local market.

## 📁 Project Structure

```text
NextCut/
├── backend/        # Express API & MongoDB Models
├── frontend/       # Customer-facing React application
└── saloon/         # Salon owner & Barber management application
```

## ⚙️ Getting Started

### Prerequisites
- Node.js (v18+)
- MongoDB

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/suchit1010p/NextCut.git
   cd NextCut
   ```

2. **Backend Setup**
   ```bash
   cd backend
   npm install
   # Create a .env file with your credentials (PORT, MONGODB_URI, secrets, etc.)
   npm run dev
   ```

3. **Frontend Setup (Customer App)**
   ```bash
   cd ../frontend
   npm install
   npm run dev
   ```

4. **Saloon App Setup (Owner App)**
   ```bash
   cd ../saloon
   npm install
   npm run dev
   ```

## 📄 License

Distributed under the ISC License. See `LICENSE` for more information.

## 👥 Authors
- **Suchit** - *Initial work* - [suchit1010p](https://github.com/suchit1010p)

---
*Built with ❤️ for a better grooming experience.*
