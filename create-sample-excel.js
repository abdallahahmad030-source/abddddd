const xlsx = require('xlsx');

// Sample data
const sampleData = [
  {
    name: 'Laptop Dell XPS 13',
    category: 'Equipment',
    quantity: 10,
    price: 1200.50,
    supplier: 'Dell Inc',
    location: 'Warehouse A',
    description: 'High-performance laptop',
    serial_number: 'DL123456',
    expiry_date: '2025-12-31',
    batch_number: 'BATCH001',
    min_stock_level: 5
  },
  {
    name: 'Wireless Mouse',
    category: 'Accessories',
    quantity: 25,
    price: 35.99,
    supplier: 'Logitech',
    location: 'Warehouse B',
    description: 'Ergonomic wireless mouse',
    serial_number: 'LG789012',
    expiry_date: '',
    batch_number: 'BATCH002',
    min_stock_level: 10
  },
  {
    name: 'Hard Drive 1TB',
    category: 'Spare Parts',
    quantity: 15,
    price: 89.99,
    supplier: 'Seagate',
    location: 'Storage Room',
    description: 'External hard drive',
    serial_number: 'SG345678',
    expiry_date: '2026-06-30',
    batch_number: 'BATCH003',
    min_stock_level: 8
  },
  {
    name: 'Office Chair',
    category: 'Equipment',
    quantity: 8,
    price: 299.99,
    supplier: 'Herman Miller',
    location: 'Office Floor',
    description: 'Ergonomic office chair',
    serial_number: 'HM901234',
    expiry_date: '',
    batch_number: 'BATCH004',
    min_stock_level: 3
  },
  {
    name: 'USB Cable',
    category: 'Accessories',
    quantity: 50,
    price: 12.99,
    supplier: 'Generic',
    location: 'Warehouse C',
    description: 'USB-C to USB-A cable',
    serial_number: 'GN567890',
    expiry_date: '',
    batch_number: 'BATCH005',
    min_stock_level: 20
  }
];

// Create workbook and worksheet
const workbook = xlsx.utils.book_new();
const worksheet = xlsx.utils.json_to_sheet(sampleData);

// Add worksheet to workbook
xlsx.utils.book_append_sheet(workbook, worksheet, 'Sample Items');

// Write to file
xlsx.writeFile(workbook, 'sample-import-template.xlsx');

console.log('Sample Excel file created: sample-import-template.xlsx');