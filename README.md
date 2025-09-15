# Inventory Management System

A comprehensive web application for managing inventory with three main categories: Equipment, Spare Parts, and Accessories.

## Features

### 📦 Inventory Management
- Add, edit, and delete inventory items
- Track quantity, price, supplier, location, serial numbers, expiry dates, and batch numbers
- Low stock alerts with customizable thresholds
- Advanced search and filtering by category
- Support for three categories: Equipment, Spare Parts, Accessories

### 💰 Sales Management
- Record sales transactions
- Link sales to customers
- Automatic inventory quantity updates
- Sales history and analytics
- Revenue tracking

### 🛒 Purchase Management
- Record purchase transactions
- Manage suppliers
- Automatic inventory quantity updates
- Purchase history and cost tracking

### 👥 Customer Management
- Add and manage customer information
- Support for both individual and business customers
- Customer contact details and history

### 📈 Reports & Analytics
- Inventory reports with value analysis
- Sales reports with top customers and items
- Purchase reports with supplier analysis
- Business overview with profit calculations
- Export to CSV functionality
- Print reports

### 🔔 Smart Alerts
- Low stock notifications across all pages
- Real-time inventory status updates
- Customizable stock level thresholds

## Technology Stack

- **Frontend:** React.js with Bootstrap for responsive UI
- **Backend:** Node.js with Express.js
- **Database:** SQLite for simple, file-based storage
- **Styling:** Bootstrap 5 with custom CSS

## Installation & Setup

### Prerequisites
- Node.js (version 14 or higher)
- npm (comes with Node.js)

### Installation Steps

1. **Install Backend Dependencies**
   ```bash
   npm install
   ```

2. **Install Frontend Dependencies**
   ```bash
   cd client
   npm install
   cd ..
   ```

3. **Start the Application**
   
   **Option 1: Development Mode (Recommended)**
   ```bash
   npm run dev
   ```
   This will start both backend (port 5000) and frontend (port 3000) simultaneously.

   **Option 2: Production Mode**
   ```bash
   # Build the frontend
   cd client
   npm run build
   cd ..
   
   # Start the server
   npm start
   ```

4. **Access the Application**
   - Development: http://localhost:3000
   - Production: http://localhost:5000

## Database Schema

The application automatically creates the following tables:

### Items Table
- id, name, category, quantity, price
- supplier, location, description
- serial_number, expiry_date, batch_number
- min_stock_level, created_at, updated_at

### Customers Table
- id, name, email, phone, address, company, created_at

### Suppliers Table
- id, name, email, phone, address, company, created_at

### Sales Table
- id, customer_id, item_id, quantity, unit_price, total_price
- sale_date, notes

### Purchases Table
- id, supplier_id, item_id, quantity, unit_price, total_price
- purchase_date, notes

## Usage Guide

### Adding Items
1. Go to Inventory page
2. Click "Add New Item"
3. Fill in item details including category (Equipment/Spare Parts/Accessories)
4. Set minimum stock level for alerts
5. Save the item

### Recording Sales
1. Go to Sales page
2. Click "Record New Sale"
3. Select customer (optional for walk-in customers)
4. Select item and quantity
5. Confirm the sale (inventory will be automatically updated)

### Recording Purchases
1. Go to Purchases page
2. Add suppliers if needed
3. Click "Record Purchase"
4. Select supplier and item
5. Enter quantity and price
6. Confirm the purchase (inventory will be automatically updated)

### Managing Customers
1. Go to Customers page
2. Add customer information
3. Specify if it's an individual or business customer
4. Use search to find customers quickly

### Generating Reports
1. Go to Reports page
2. Select report type (Inventory/Sales/Purchases/Overview)
3. Set date range for sales and purchase reports
4. View analytics and export to CSV if needed

## Features Highlights

### Smart Inventory Tracking
- Real-time stock levels
- Automatic updates from sales and purchases
- Low stock alerts with visual indicators
- Detailed item information including serial numbers and expiry dates

### Comprehensive Sales System
- Support for both registered customers and walk-in sales
- Automatic stock validation
- Sales history with customer and item details
- Revenue tracking and analytics

### Supplier Management
- Complete supplier database
- Purchase history tracking
- Supplier performance analytics

### Advanced Reporting
- Multiple report types with visual analytics
- Date range filtering
- Export capabilities
- Print-friendly formats

### User-Friendly Interface
- Responsive design works on all devices
- Intuitive navigation with sidebar menu
- Real-time alerts and notifications
- Search and filter capabilities

## File Structure

```
inventory-management-system/
├── server.js                 # Backend server
├── package.json              # Backend dependencies
├── inventory.db              # SQLite database (auto-created)
├── client/                   # React frontend
│   ├── package.json          # Frontend dependencies
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── App.js            # Main app component
│       ├── index.js          # React entry point
│       ├── index.css         # Global styles
│       └── components/       # React components
│           ├── Dashboard.js   # Dashboard page
│           ├── Inventory.js   # Inventory management
│           ├── Sales.js       # Sales management
│           ├── Purchases.js   # Purchase management
│           ├── Customers.js   # Customer management
│           └── Reports.js     # Reports and analytics
└── README.md                 # This file
```

## API Endpoints

### Items
- GET `/api/items` - Get all items
- GET `/api/items/low-stock` - Get low stock items
- POST `/api/items` - Create new item
- PUT `/api/items/:id` - Update item
- DELETE `/api/items/:id` - Delete item

### Sales
- GET `/api/sales` - Get all sales
- POST `/api/sales` - Record new sale

### Purchases
- GET `/api/purchases` - Get all purchases
- POST `/api/purchases` - Record new purchase

### Customers
- GET `/api/customers` - Get all customers
- POST `/api/customers` - Create new customer
- PUT `/api/customers/:id` - Update customer
- DELETE `/api/customers/:id` - Delete customer

### Suppliers
- GET `/api/suppliers` - Get all suppliers
- POST `/api/suppliers` - Create new supplier

### Dashboard
- GET `/api/dashboard/stats` - Get dashboard statistics

## Troubleshooting

### Common Issues

1. **Port already in use**
   - Change the PORT in server.js or kill the process using the port

2. **Database errors**
   - Delete inventory.db file to reset the database
   - Restart the server to recreate tables

3. **Frontend not loading**
   - Make sure you've installed client dependencies
   - Check if the backend server is running

4. **Low stock alerts not showing**
   - Check if min_stock_level is set for items
   - Refresh the page to update alerts

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support or questions, please create an issue in the repository or contact the development team.