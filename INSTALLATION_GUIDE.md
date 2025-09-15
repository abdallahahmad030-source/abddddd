# Installation Guide - Inventory Management System

## Prerequisites

Before running the application, you need to install Node.js and npm.

### Step 1: Install Node.js

1. Go to [https://nodejs.org/](https://nodejs.org/)
2. Download the LTS version (recommended)
3. Run the installer and follow the installation wizard
4. Restart your computer after installation

### Step 2: Verify Installation

Open Command Prompt or PowerShell and run:
```bash
node --version
npm --version
```

You should see version numbers for both commands.

## Installation Steps

### Method 1: Using the Setup Script (Recommended)

1. Right-click on `setup-and-run.ps1`
2. Select "Run with PowerShell"
3. If you get an execution policy error, run PowerShell as Administrator and execute:
   ```powershell
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
   ```
4. Then run the script again

### Method 2: Manual Installation

1. Open Command Prompt or PowerShell in the project directory
2. Install backend dependencies:
   ```bash
   npm install
   ```
3. Install frontend dependencies:
   ```bash
   cd client
   npm install
   cd ..
   ```
4. Start the application:
   ```bash
   npm run dev
   ```

### Method 3: Using Batch File (Windows)

Double-click on `start.bat` file to automatically install dependencies and start the application.

## Running the Application

After installation, you can start the application using any of these methods:

### Development Mode (Recommended)
```bash
npm run dev
```
This starts both backend and frontend servers simultaneously.

### Production Mode
```bash
npm run build
npm start
```

## Accessing the Application

- **Frontend (User Interface):** http://localhost:3000
- **Backend API:** http://localhost:5000

## Default Features

The application comes with:

### 📦 Inventory Management
- Three categories: Equipment, Spare Parts, Accessories
- Add, edit, delete items
- Track quantities, prices, suppliers, locations
- Serial numbers, expiry dates, batch numbers
- Low stock alerts

### 💰 Sales Management
- Record sales transactions
- Link to customers
- Automatic inventory updates
- Sales history and analytics

### 🛒 Purchase Management
- Record purchases from suppliers
- Supplier management
- Automatic inventory updates
- Purchase history

### 👥 Customer Management
- Customer database
- Individual and business customers
- Contact information

### 📈 Reports & Analytics
- Inventory reports
- Sales reports
- Purchase reports
- Business overview
- Export to CSV

### 🏠 Dashboard
- Overview statistics
- Low stock alerts
- Recent sales
- Quick insights

## Troubleshooting

### Common Issues

1. **"npm is not recognized"**
   - Install Node.js from nodejs.org
   - Restart your computer
   - Make sure Node.js is added to PATH

2. **Port already in use**
   - Close other applications using ports 3000 or 5000
   - Or change ports in the configuration

3. **Database errors**
   - The SQLite database is created automatically
   - If issues persist, delete `inventory.db` and restart

4. **Permission errors**
   - Run Command Prompt as Administrator
   - Or use PowerShell with appropriate execution policy

### Getting Help

1. Check the console for error messages
2. Ensure all dependencies are installed
3. Verify Node.js and npm are working
4. Check if ports 3000 and 5000 are available

## File Structure Overview

```
inventory-management-system/
├── server.js              # Backend server
├── package.json           # Backend dependencies
├── client/                # React frontend
│   ├── package.json       # Frontend dependencies
│   ├── public/
│   └── src/
│       ├── App.js         # Main app
│       ├── components/    # All pages
│       └── index.css      # Styles
├── start.bat              # Windows batch file
├── setup-and-run.ps1      # PowerShell script
└── README.md              # Detailed documentation
```

## Next Steps

1. Install Node.js if not already installed
2. Run the setup script or install manually
3. Access the application at http://localhost:3000
4. Start adding your inventory items
5. Configure customers and suppliers
6. Begin recording sales and purchases

The application will automatically create the database and all necessary tables on first run.