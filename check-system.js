// System Check Script for Inventory Management System
const fs = require('fs');
const path = require('path');

console.log('🔍 Checking Inventory Management System...\n');

// Check if required files exist
const requiredFiles = [
    'server.js',
    'package.json',
    'client/package.json',
    'client/src/App.js',
    'client/src/index.js',
    'client/public/index.html',
    'client/src/components/Dashboard.js',
    'client/src/components/Inventory.js',
    'client/src/components/Sales.js',
    'client/src/components/Purchases.js',
    'client/src/components/Customers.js',
    'client/src/components/Reports.js'
];

let allFilesExist = true;

console.log('📁 Checking required files:');
requiredFiles.forEach(file => {
    if (fs.existsSync(path.join(__dirname, file))) {
        console.log(`✅ ${file}`);
    } else {
        console.log(`❌ ${file} - MISSING`);
        allFilesExist = false;
    }
});

console.log('\n📦 Checking directories:');
const requiredDirs = [
    'client',
    'client/src',
    'client/src/components',
    'client/public'
];

requiredDirs.forEach(dir => {
    if (fs.existsSync(path.join(__dirname, dir))) {
        console.log(`✅ ${dir}/`);
    } else {
        console.log(`❌ ${dir}/ - MISSING`);
        allFilesExist = false;
    }
});

console.log('\n🔧 System Requirements:');

// Check Node.js
try {
    const { execSync } = require('child_process');
    const nodeVersion = execSync('node --version', { encoding: 'utf8' }).trim();
    console.log(`✅ Node.js: ${nodeVersion}`);
    
    const npmVersion = execSync('npm --version', { encoding: 'utf8' }).trim();
    console.log(`✅ npm: ${npmVersion}`);
} catch (error) {
    console.log('❌ Node.js or npm not found');
    console.log('   Please install Node.js from https://nodejs.org/');
    allFilesExist = false;
}

console.log('\n📋 Project Structure:');
console.log(`
inventory-management-system/
├── 📄 server.js              (Backend server)
├── 📄 package.json           (Backend dependencies)
├── 📄 README.md              (Documentation)
├── 📄 QUICK_START.md         (Quick start guide)
├── 📄 start.bat              (Windows startup script)
├── 📁 client/                (React frontend)
│   ├── 📄 package.json       (Frontend dependencies)
│   ├── 📁 public/
│   │   └── 📄 index.html
│   └── 📁 src/
│       ├── 📄 App.js         (Main application)
│       ├── 📄 index.js       (React entry point)
│       ├── 📄 index.css      (Global styles)
│       └── 📁 components/    (React components)
│           ├── 📄 Dashboard.js
│           ├── 📄 Inventory.js
│           ├── 📄 Sales.js
│           ├── 📄 Purchases.js
│           ├── 📄 Customers.js
│           └── 📄 Reports.js
`);

console.log('\n🚀 Next Steps:');
if (allFilesExist) {
    console.log('✅ All files are present!');
    console.log('\nTo start the application:');
    console.log('1. Double-click start.bat (Windows)');
    console.log('2. Or run: npm install && cd client && npm install && cd .. && npm run dev');
    console.log('\nThen open: http://localhost:3000');
} else {
    console.log('❌ Some files are missing. Please check the installation.');
}

console.log('\n📚 Features Available:');
console.log('• 📦 Inventory Management (Equipment, Spare Parts, Accessories)');
console.log('• 💰 Sales Management with Customer Tracking');
console.log('• 🛒 Purchase Management with Supplier Tracking');
console.log('• 👥 Customer Database Management');
console.log('• 📈 Reports & Analytics with Export');
console.log('• 🔔 Low Stock Alerts');
console.log('• 🏠 Dashboard with Key Metrics');

console.log('\n🎯 Ready to manage your inventory efficiently!');