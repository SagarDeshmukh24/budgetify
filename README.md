# Budgetify - Personal Finance Management System

![Budgetify Logo](https://img.shields.io/badge/Budgetify-Finance%20Manager-blue)
![Django](https://img.shields.io/badge/Django-Backend-green)
![Angular](https://img.shields.io/badge/Angular-Frontend-red)
![Python](https://img.shields.io/badge/Python-3.10+-blue)
![License](https://img.shields.io/badge/License-MIT-yellow)

**Budgetify** is a comprehensive personal finance management system that helps users track their income, expenses, savings goals, and financial transactions. The application provides both a user-facing frontend and an admin panel for managing users and financial data.

## 📋 Table of Contents

- [Project Overview](#project-overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Installation](#installation)
- [Usage](#usage)
- [API Endpoints](#api-endpoints)
- [Project Structure](#project-structure)
- [Contributing](#contributing)
- [License](#license)

## 🎯 Project Overview

Budgetify is designed to help individuals manage their personal finances effectively. The system consists of three main components:

1. **Backend API** (Django REST Framework) - Handles all business logic and data management
2. **User Frontend** (Angular) - Main user interface for managing personal finances
3. **Admin Panel** (Angular) - Administrative interface for managing users and system data

The application supports features like expense tracking, income management, savings goals, financial insights, and automated Telegram notifications.

## ✨ Features

### User Features
- **User Authentication**: Secure login and registration system
- **Profile Management**: User profiles with photo upload capability
- **Expense Tracking**: Categorize and track all expenses
- **Income Management**: Track deposits and income sources
- **Savings Goals**: Set and track financial goals
- **Transaction History**: Complete transaction history with filtering
- **Financial Insights**: AI-powered financial analysis and suggestions
- **Telegram Integration**: Automated financial updates via Telegram bot

### Admin Features
- **User Management**: View and manage all users
- **Customer Support**: Contact form management
- **System Analytics**: Overview of system usage and statistics
- **Data Management**: Manage financial categories and system data

### Technical Features
- **RESTful API**: Full-featured REST API with JWT authentication
- **CORS Support**: Cross-origin resource sharing enabled
- **Database**: SQLite for development, easily configurable for production
- **Real-time Updates**: WebSocket support for live notifications

## 🛠 Tech Stack

### Backend (Django)
- **Framework**: Django 6.0+
- **API**: Django REST Framework
- **Authentication**: JWT (SimpleJWT)
- **Database**: SQLite (configurable for PostgreSQL/MySQL)
- **Caching**: Redis (optional)
- **Task Queue**: Celery (optional)
- **Telegram Bot**: Python-telegram-bot integration

### Frontend (Angular)
- **Framework**: Angular 21.1+ (User Interface)
- **Framework**: Angular 18.2+ (Admin Panel)
- **Styling**: CSS3 with responsive design
- **HTTP Client**: Angular HttpClient for API communication
- **Forms**: Angular Reactive Forms
- **Routing**: Angular Router

### Development Tools
- **Package Manager**: npm
- **Build Tool**: Angular CLI
- **Version Control**: Git
- **Code Quality**: ESLint, Prettier

## 🏗 Architecture

### System Architecture Diagram

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   User Frontend │    │   Admin Panel   │    │  Telegram Bot   │
│   (Angular 21)  │    │  (Angular 18)   │    │                 │
└─────────┬───────┘    └─────────┬───────┘    └─────────┬───────┘
          │                      │                      │
          └──────────────────────┼──────────────────────┘
                                 │
                    ┌─────────────▼─────────────┐
                    │      Backend API          │
                    │    (Django + DRF)         │
                    │                           │
                    │  ┌─────────────────────┐  │
                    │  │   JWT Authentication│  │
                    │  └─────────────────────┘  │
                    │                           │
                    │  ┌─────────────────────┐  │
                    │  │   Database (SQLite) │  │
                    │  └─────────────────────┘  │
                    │                           │
                    │  ┌─────────────────────┐  │
                    │  │   Telegram Bot API  │  │
                    │  └─────────────────────┘  │
                    └───────────────────────────┘
```

### Data Flow

1. **User Registration/Login**: Users authenticate via JWT tokens
2. **Data Synchronization**: Real-time data sync between frontend and backend
3. **Telegram Integration**: Automated financial updates sent to users
4. **Goal Tracking**: Progress tracking for savings and investment goals
5. **Analytics**: AI-powered insights generated from transaction data

## 🚀 Installation

### Prerequisites

- Python 3.10 or higher
- Node.js 18.0 or higher
- npm 8.0 or higher
- Git

### Backend Setup

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd Budgetify/backend
   ```

2. **Create virtual environment:**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Database setup:**
   ```bash
   python manage.py migrate
   python manage.py createsuperuser
   ```

5. **Run the development server:**
   ```bash
   python manage.py runserver
   ```

### Frontend Setup

1. **Navigate to frontend directory:**
   ```bash
   cd ../frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start development server:**
   ```bash
   npm start
   ```

   The application will be available at `http://localhost:4200`

### Admin Panel Setup

1. **Navigate to admin directory:**
   ```bash
   cd ../admin
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start development server:**
   ```bash
   ng serve
   ```

   The admin panel will be available at `http://localhost:4200`

## 📖 Usage

### User Interface

1. **Registration**: New users can register with email and password
2. **Login**: Existing users can login with their credentials
3. **Dashboard**: View financial overview and recent transactions
4. **Expenses**: Add, edit, and categorize expenses
5. **Income**: Track deposits and income sources
6. **Goals**: Set and monitor savings goals
7. **Profile**: Manage profile information and photo

### Admin Interface

1. **Login**: Admin users can access the admin panel
2. **User Management**: View and manage all registered users
3. **Contact Forms**: Review and respond to user inquiries
4. **System Analytics**: View system usage statistics

### API Usage

The backend provides a comprehensive REST API. Base URL: `http://localhost:8000/api/`

#### Authentication
```bash
# Login
POST /api/auth/login/
Content-Type: application/json

{
    "email": "user@example.com",
    "password": "password123"
}

# Response
{
    "access": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
    "refresh": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9..."
}
```

#### Example API Calls
```bash
# Get user profile
GET /api/user/profile/
Authorization: Bearer <access_token>

# Add expense
POST /api/expense/
Authorization: Bearer <access_token>
Content-Type: application/json

{
    "type": "food",
    "description": "Lunch at restaurant",
    "amount": 500
}
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/login/` - User login
- `POST /api/auth/register/` - User registration
- `POST /api/auth/logout/` - User logout
- `POST /api/auth/reset-password/` - Password reset request
- `POST /api/auth/verify-otp/` - OTP verification

### User Management
- `GET /api/user/profile/` - Get user profile
- `PUT /api/user/profile/` - Update user profile
- `POST /api/user/upload-photo/` - Upload profile photo
- `GET /api/user/transactions/` - Get user transactions
- `GET /api/user/goals/` - Get user goals

### Financial Data
- `GET /api/expense/` - Get expenses
- `POST /api/expense/` - Add expense
- `GET /api/deposite/` - Get deposits
- `POST /api/deposite/` - Add deposit
- `GET /api/transaction/` - Get transactions
- `POST /api/transaction/` - Add transaction

### Goals
- `GET /api/goals/` - Get goals
- `POST /api/goals/` - Create goal
- `PUT /api/goals/<id>/` - Update goal
- `DELETE /api/goals/<id>/` - Delete goal

### Admin
- `GET /api/admin/users/` - Get all users
- `GET /api/admin/transactions/` - Get all transactions
- `POST /api/contact/` - Submit contact form

## 📁 Project Structure

```
Budgetify/
├── backend/                    # Django Backend API
│   ├── myproject/             # Django project configuration
│   │   ├── settings.py        # Application settings
│   │   ├── urls.py           # URL routing
│   │   └── wsgi.py           # WSGI application
│   ├── customer/             # Customer management
│   │   ├── models.py         # Customer models
│   │   ├── views.py          # Customer API views
│   │   └── urls.py           # Customer endpoints
│   ├── transaction/          # Transaction management
│   │   ├── models.py         # Transaction models
│   │   ├── views.py          # Transaction API views
│   │   └── urls.py           # Transaction endpoints
│   ├── expense/              # Expense tracking
│   │   ├── models.py         # Expense models
│   │   ├── views.py          # Expense API views
│   │   └── urls.py           # Expense endpoints
│   ├── deposite/             # Deposit tracking
│   │   ├── models.py         # Deposit models
│   │   ├── views.py          # Deposit API views
│   │   └── urls.py           # Deposit endpoints
│   ├── goals/                # Savings goals
│   │   ├── models.py         # Goal models
│   │   ├── serializers.py    # Goal serializers
│   │   ├── views.py          # Goal API views
│   │   └── urls.py           # Goal endpoints
│   ├── user/                 # User authentication
│   │   ├── models.py         # User models
│   │   ├── views.py          # User API views
│   │   └── urls.py           # User endpoints
│   ├── plan/                 # Subscription plans
│   │   ├── models.py         # Plan models
│   │   ├── views.py          # Plan API views
│   │   └── urls.py           # Plan endpoints
│   ├── llm/                  # AI/ML integration
│   │   ├── models.py         # LLM models
│   │   ├── views.py          # LLM API views
│   │   └── urls.py           # LLM endpoints
│   ├── contact/              # Contact form
│   │   ├── models.py         # Contact models
│   │   ├── views.py          # Contact API views
│   │   └── urls.py           # Contact endpoints
│   └── manage.py             # Django management script
├── frontend/                 # User Frontend (Angular)
│   ├── src/
│   │   ├── app/
│   │   │   ├── app.component.ts    # Main app component
│   │   │   ├── app.routes.ts       # Route configuration
│   │   │   ├── dashboard/          # Dashboard module
│   │   │   ├── profile/            # Profile module
│   │   │   ├── goals/              # Goals module
│   │   │   ├── transaction/        # Transaction module
│   │   │   └── auth/               # Authentication module
│   │   ├── assets/                 # Static assets
│   │   └── styles.css              # Global styles
│   ├── package.json                # Dependencies
│   └── angular.json                # Angular configuration
├── admin/                        # Admin Panel (Angular)
│   ├── src/
│   │   ├── app/
│   │   │   ├── app.component.ts    # Admin app component
│   │   │   ├── dashboard/          # Admin dashboard
│   │   │   ├── user/               # User management
│   │   │   ├── profile/            # Admin profile
│   │   │   └── login/              # Admin login
│   │   └── assets/                 # Admin assets
│   ├── package.json                # Admin dependencies
│   └── angular.json                # Admin configuration
└── README.md                       # This file
```

## 🤝 Contributing

We welcome contributions to Budgetify! Here's how you can help:

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **Commit your changes**: `git commit -m 'Add some amazing feature'`
4. **Push to the branch**: `git push origin feature/amazing-feature`
5. **Open a Pull Request**

### Development Guidelines

- Follow PEP 8 for Python code
- Use TypeScript strict mode for Angular components
- Write tests for new features
- Update documentation for any changes
- Use meaningful commit messages

### Code Style

- **Python**: Use Black for code formatting
- **TypeScript**: Use ESLint and Prettier
- **Git**: Follow conventional commit standards

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Django Community for the excellent web framework
- Angular Team for the powerful frontend framework
- All contributors who have helped improve this project

## 📞 Support

If you have any questions or need assistance:

- Create an issue on our [GitHub repository](https://github.com/your-repo/budgetify)
- Email us at support@budgetify.com
- Join our [Telegram community](https://t.me/budgetifycommunity)

---

**Budgetify** - Take control of your finances today! 💰📊