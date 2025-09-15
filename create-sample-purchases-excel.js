const xlsx = require('xlsx');

// Sample purchase data
const samplePurchases = [
  {
    supplier_name: 'Dell Inc',
    item_name: 'Laptop Dell XPS 13',
    quantity: 5,
    unit_price: 1150.00,
    notes: 'Bulk purchase for office',
    purchase_date: '2024-01-15'
  },
  {
    supplier_name: 'Logitech',
    item_name: 'Wireless Mouse',
    quantity: 20,
    unit_price: 32.50,
    notes: 'Monthly stock replenishment',
    purchase_date: '2024-01-15'
  },
  {
    supplier_name: 'Seagate',
    item_name: 'Hard Drive 1TB',
    quantity: 10,
    unit_price: 85.00,
    notes: 'Storage upgrade project',
    purchase_date: '2024-01-16'
  },
  {
    supplier_name: 'Herman Miller',
    item_name: 'Office Chair',
    quantity: 3,
    unit_price: 280.00,
    notes: 'New employee setup',
    purchase_date: '2024-01-16'
  },
  {
    supplier_name: 'Generic',
    item_name: 'USB Cable',
    quantity: 30,
    unit_price: 11.50,
    notes: 'Replacement cables',
    purchase_date: '2024-01-17'
  }
];

// Create workbook and worksheet
const workbook = xlsx.utils.book_new();
const worksheet = xlsx.utils.json_to_sheet(samplePurchases);

// Add worksheet to workbook
xlsx.utils.book_append_sheet(workbook, worksheet, 'Sample Purchases');

// Write to file
xlsx.writeFile(workbook, 'sample-purchases-template.xlsx');

console.log('Sample purchases Excel file created: sample-purchases-template.xlsx');