const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const multer = require('multer');
const xlsx = require('xlsx');
const csv = require('csv-parser');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 5000;

// Configure multer for file uploads
const upload = multer({ 
  dest: 'uploads/',
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.xlsx', '.xls', '.csv'];
    const fileExtension = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(fileExtension)) {
      cb(null, true);
    } else {
      cb(new Error('Only Excel (.xlsx, .xls) and CSV files are allowed!'), false);
    }
  }
});

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Serve static files from React build
app.use(express.static(path.join(__dirname, 'client/build')));

// Initialize SQLite Database
const db = new sqlite3.Database('./inventory.db', (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database.');
    initializeDatabase();
  }
});

// Initialize database tables
function initializeDatabase() {
  // Items table
  db.run(`CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('Equipment', 'Spare Parts', 'Accessories')),
    quantity INTEGER NOT NULL DEFAULT 0,
    price REAL NOT NULL DEFAULT 0,
    supplier TEXT,
    location TEXT,
    description TEXT,
    serial_number TEXT,
    expiry_date DATE,
    batch_number TEXT,
    min_stock_level INTEGER DEFAULT 10,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Customers table
  db.run(`CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE,
    phone TEXT,
    address TEXT,
    company TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Suppliers table
  db.run(`CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    address TEXT,
    company TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Sales table
  db.run(`CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER,
    item_id INTEGER,
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    total_price REAL NOT NULL,
    sale_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    FOREIGN KEY (customer_id) REFERENCES customers (id),
    FOREIGN KEY (item_id) REFERENCES items (id)
  )`);

  // Purchases table
  db.run(`CREATE TABLE IF NOT EXISTS purchases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    supplier_id INTEGER,
    item_id INTEGER,
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    total_price REAL NOT NULL,
    purchase_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    FOREIGN KEY (supplier_id) REFERENCES suppliers (id),
    FOREIGN KEY (item_id) REFERENCES items (id)
  )`);

  console.log('Database tables initialized.');
}

// API Routes

// Items Routes
app.get('/api/items', (req, res) => {
  db.all('SELECT * FROM items ORDER BY created_at DESC', (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

app.get('/api/items/low-stock', (req, res) => {
  db.all('SELECT * FROM items WHERE quantity <= min_stock_level ORDER BY quantity ASC', (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

app.post('/api/items', (req, res) => {
  const { name, category, quantity, price, supplier, location, description, serial_number, expiry_date, batch_number, min_stock_level } = req.body;
  
  db.run(`INSERT INTO items (name, category, quantity, price, supplier, location, description, serial_number, expiry_date, batch_number, min_stock_level)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [name, category, quantity, price, supplier, location, description, serial_number, expiry_date, batch_number, min_stock_level || 10],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        res.json({ id: this.lastID, message: 'Item created successfully' });
      }
    });
});

app.put('/api/items/:id', (req, res) => {
  const { id } = req.params;
  const { name, category, quantity, price, supplier, location, description, serial_number, expiry_date, batch_number, min_stock_level } = req.body;
  
  db.run(`UPDATE items SET name = ?, category = ?, quantity = ?, price = ?, supplier = ?, location = ?, 
          description = ?, serial_number = ?, expiry_date = ?, batch_number = ?, min_stock_level = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?`,
    [name, category, quantity, price, supplier, location, description, serial_number, expiry_date, batch_number, min_stock_level, id],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        res.json({ message: 'Item updated successfully' });
      }
    });
});

app.delete('/api/items/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM items WHERE id = ?', [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json({ message: 'Item deleted successfully' });
    }
  });
});

// Bulk import items from Excel/CSV
app.post('/api/items/bulk-import', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const filePath = req.file.path;
  const fileExtension = path.extname(req.file.originalname).toLowerCase();
  let items = [];

  try {
    if (fileExtension === '.csv') {
      // Handle CSV files
      const results = [];
      fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', () => {
          processImportData(results, res, filePath);
        })
        .on('error', (err) => {
          fs.unlinkSync(filePath); // Clean up uploaded file
          res.status(500).json({ error: 'Error reading CSV file: ' + err.message });
        });
    } else {
      // Handle Excel files
      const workbook = xlsx.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = xlsx.utils.sheet_to_json(worksheet);
      processImportData(jsonData, res, filePath);
    }
  } catch (error) {
    fs.unlinkSync(filePath); // Clean up uploaded file
    res.status(500).json({ error: 'Error processing file: ' + error.message });
  }
});

// Function to process imported data
function processImportData(data, res, filePath) {
  const validItems = [];
  const errors = [];

  data.forEach((row, index) => {
    const item = {
      name: row.name || row.Name || row.اسم_المنتج || '',
      category: row.category || row.Category || row.الفئة || 'Equipment',
      quantity: parseInt(row.quantity || row.Quantity || row.الكمية || 0),
      price: parseFloat(row.price || row.Price || row.السعر || 0),
      supplier: row.supplier || row.Supplier || row.المورد || '',
      location: row.location || row.Location || row.الموقع || '',
      description: row.description || row.Description || row.الوصف || '',
      serial_number: row.serial_number || row['Serial Number'] || row.الرقم_التسلسلي || '',
      expiry_date: row.expiry_date || row['Expiry Date'] || row.تاريخ_الانتهاء || null,
      batch_number: row.batch_number || row['Batch Number'] || row.رقم_الدفعة || '',
      min_stock_level: parseInt(row.min_stock_level || row['Min Stock Level'] || row.الحد_الأدنى || 10)
    };

    // Validate required fields
    if (!item.name) {
      errors.push(`Row ${index + 1}: Name is required`);
      return;
    }

    if (!['Equipment', 'Spare Parts', 'Accessories'].includes(item.category)) {
      item.category = 'Equipment'; // Default category
    }

    if (isNaN(item.quantity) || item.quantity < 0) {
      errors.push(`Row ${index + 1}: Invalid quantity`);
      return;
    }

    if (isNaN(item.price) || item.price < 0) {
      errors.push(`Row ${index + 1}: Invalid price`);
      return;
    }

    validItems.push(item);
  });

  if (errors.length > 0) {
    fs.unlinkSync(filePath); // Clean up uploaded file
    return res.status(400).json({ error: 'Validation errors', details: errors });
  }

  // Insert valid items into database
  let insertedCount = 0;
  let insertErrors = [];

  if (validItems.length === 0) {
    fs.unlinkSync(filePath);
    return res.status(400).json({ error: 'No valid items found in the file' });
  }

  db.serialize(() => {
    db.run('BEGIN TRANSACTION');
    
    const stmt = db.prepare(`INSERT INTO items (name, category, quantity, price, supplier, location, description, serial_number, expiry_date, batch_number, min_stock_level)
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    
    validItems.forEach((item, index) => {
      stmt.run([
        item.name, item.category, item.quantity, item.price, item.supplier,
        item.location, item.description, item.serial_number, item.expiry_date,
        item.batch_number, item.min_stock_level
      ], function(err) {
        if (err) {
          insertErrors.push(`Item ${index + 1}: ${err.message}`);
        } else {
          insertedCount++;
        }
        
        // Check if all items processed
        if (insertedCount + insertErrors.length === validItems.length) {
          stmt.finalize();
          
          if (insertErrors.length > 0) {
            db.run('ROLLBACK');
            fs.unlinkSync(filePath);
            res.status(500).json({ error: 'Database errors', details: insertErrors });
          } else {
            db.run('COMMIT');
            fs.unlinkSync(filePath); // Clean up uploaded file
            res.json({ 
              message: `Successfully imported ${insertedCount} items`,
              imported_count: insertedCount 
            });
          }
        }
      });
    });
  });
}

// Export low stock items
app.get('/api/items/export/low-stock', (req, res) => {
  db.all('SELECT * FROM items WHERE quantity <= min_stock_level ORDER BY quantity ASC', (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      // Create Excel workbook
      const workbook = xlsx.utils.book_new();
      const worksheet = xlsx.utils.json_to_sheet(rows);
      xlsx.utils.book_append_sheet(workbook, worksheet, 'Low Stock Items');
      
      // Generate buffer
      const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
      
      res.setHeader('Content-Disposition', 'attachment; filename=low-stock-items.xlsx');
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.send(buffer);
    }
  });
});

// Export equipment items only
app.get('/api/items/export/equipment', (req, res) => {
  db.all("SELECT * FROM items WHERE category = 'Equipment' ORDER BY name ASC", (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      // Create Excel workbook
      const workbook = xlsx.utils.book_new();
      const worksheet = xlsx.utils.json_to_sheet(rows);
      xlsx.utils.book_append_sheet(workbook, worksheet, 'Equipment Items');
      
      // Generate buffer
      const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
      
      res.setHeader('Content-Disposition', 'attachment; filename=equipment-items.xlsx');
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.send(buffer);
    }
  });
});

// Customers Routes
app.get('/api/customers', (req, res) => {
  db.all('SELECT * FROM customers ORDER BY created_at DESC', (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

app.post('/api/customers', (req, res) => {
  const { name, email, phone, address, company } = req.body;
  
  db.run('INSERT INTO customers (name, email, phone, address, company) VALUES (?, ?, ?, ?, ?)',
    [name, email, phone, address, company],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        res.json({ id: this.lastID, message: 'Customer created successfully' });
      }
    });
});

app.put('/api/customers/:id', (req, res) => {
  const { id } = req.params;
  const { name, email, phone, address, company } = req.body;
  
  db.run('UPDATE customers SET name = ?, email = ?, phone = ?, address = ?, company = ? WHERE id = ?',
    [name, email, phone, address, company, id],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        res.json({ message: 'Customer updated successfully' });
      }
    });
});

app.delete('/api/customers/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM customers WHERE id = ?', [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json({ message: 'Customer deleted successfully' });
    }
  });
});

// Get customer sales by date range
app.get('/api/customers/:id/sales', (req, res) => {
  const { id } = req.params;
  const { start_date, end_date } = req.query;
  
  let query = `
    SELECT 
      s.*,
      i.name as item_name,
      i.category,
      c.name as customer_name
    FROM sales s
    LEFT JOIN items i ON s.item_id = i.id
    LEFT JOIN customers c ON s.customer_id = c.id
    WHERE s.customer_id = ?
  `;
  
  const params = [id];
  
  if (start_date && end_date) {
    query += ` AND DATE(s.sale_date) BETWEEN DATE(?) AND DATE(?)`;
    params.push(start_date, end_date);
  } else if (start_date) {
    query += ` AND DATE(s.sale_date) >= DATE(?)`;
    params.push(start_date);
  } else if (end_date) {
    query += ` AND DATE(s.sale_date) <= DATE(?)`;
    params.push(end_date);
  }
  
  query += ` ORDER BY s.sale_date DESC`;
  
  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      // Calculate summary statistics
      const totalSales = rows.reduce((sum, sale) => sum + sale.total_price, 0);
      const totalQuantity = rows.reduce((sum, sale) => sum + sale.quantity, 0);
      const uniqueItems = [...new Set(rows.map(sale => sale.item_id))].length;
      
      res.json({
        sales: rows,
        summary: {
          total_sales: totalSales,
          total_quantity: totalQuantity,
          unique_items: uniqueItems,
          transaction_count: rows.length
        }
      });
    }
  });
});

// Suppliers Routes
app.get('/api/suppliers', (req, res) => {
  db.all('SELECT * FROM suppliers ORDER BY created_at DESC', (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

app.post('/api/suppliers', (req, res) => {
  const { name, email, phone, address, company } = req.body;
  
  db.run('INSERT INTO suppliers (name, email, phone, address, company) VALUES (?, ?, ?, ?, ?)',
    [name, email, phone, address, company],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        res.json({ id: this.lastID, message: 'Supplier created successfully' });
      }
    });
});

// Sales Routes
app.get('/api/sales', (req, res) => {
  db.all(`SELECT s.*, c.name as customer_name, i.name as item_name 
          FROM sales s 
          LEFT JOIN customers c ON s.customer_id = c.id 
          LEFT JOIN items i ON s.item_id = i.id 
          ORDER BY s.sale_date DESC`, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

app.post('/api/sales', (req, res) => {
  const { customer_id, item_id, quantity, unit_price, notes } = req.body;
  const total_price = quantity * unit_price;
  
  // Start transaction
  db.serialize(() => {
    db.run('BEGIN TRANSACTION');
    
    // Insert sale
    db.run('INSERT INTO sales (customer_id, item_id, quantity, unit_price, total_price, notes) VALUES (?, ?, ?, ?, ?, ?)',
      [customer_id, item_id, quantity, unit_price, total_price, notes],
      function(err) {
        if (err) {
          db.run('ROLLBACK');
          res.status(500).json({ error: err.message });
        } else {
          // Update item quantity
          db.run('UPDATE items SET quantity = quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [quantity, item_id],
            function(err) {
              if (err) {
                db.run('ROLLBACK');
                res.status(500).json({ error: err.message });
              } else {
                db.run('COMMIT');
                res.json({ id: this.lastID, message: 'Sale recorded successfully' });
              }
            });
        }
      });
  });
});

// Purchases Routes
app.get('/api/purchases', (req, res) => {
  db.all(`SELECT p.*, s.name as supplier_name, i.name as item_name 
          FROM purchases p 
          LEFT JOIN suppliers s ON p.supplier_id = s.id 
          LEFT JOIN items i ON p.item_id = i.id 
          ORDER BY p.purchase_date DESC`, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

app.post('/api/purchases', (req, res) => {
  const { supplier_id, item_id, quantity, unit_price, notes } = req.body;
  const total_price = quantity * unit_price;
  
  // Start transaction
  db.serialize(() => {
    db.run('BEGIN TRANSACTION');
    
    // Insert purchase
    db.run('INSERT INTO purchases (supplier_id, item_id, quantity, unit_price, total_price, notes) VALUES (?, ?, ?, ?, ?, ?)',
      [supplier_id, item_id, quantity, unit_price, total_price, notes],
      function(err) {
        if (err) {
          db.run('ROLLBACK');
          res.status(500).json({ error: err.message });
        } else {
          // Update item quantity
          db.run('UPDATE items SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [quantity, item_id],
            function(err) {
              if (err) {
                db.run('ROLLBACK');
                res.status(500).json({ error: err.message });
              } else {
                db.run('COMMIT');
                res.json({ id: this.lastID, message: 'Purchase recorded successfully' });
              }
            });
        }
      });
  });
});

// Bulk import purchases from Excel/CSV
app.post('/api/purchases/bulk-import', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const filePath = req.file.path;
  const fileExtension = path.extname(req.file.originalname).toLowerCase();

  try {
    if (fileExtension === '.csv') {
      // Handle CSV files
      const results = [];
      fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', () => {
          processPurchaseImportData(results, res, filePath);
        })
        .on('error', (err) => {
          fs.unlinkSync(filePath);
          res.status(500).json({ error: 'Error reading CSV file: ' + err.message });
        });
    } else {
      // Handle Excel files
      const workbook = xlsx.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = xlsx.utils.sheet_to_json(worksheet);
      processPurchaseImportData(jsonData, res, filePath);
    }
  } catch (error) {
    fs.unlinkSync(filePath);
    res.status(500).json({ error: 'Error processing file: ' + error.message });
  }
});

// Function to process imported purchase data
function processPurchaseImportData(data, res, filePath) {
  const validPurchases = [];
  const errors = [];

  // First, get all suppliers and items for validation
  db.serialize(() => {
    db.all('SELECT * FROM suppliers', (err, suppliers) => {
      if (err) {
        fs.unlinkSync(filePath);
        return res.status(500).json({ error: 'Error fetching suppliers: ' + err.message });
      }

      db.all('SELECT * FROM items', (err, items) => {
        if (err) {
          fs.unlinkSync(filePath);
          return res.status(500).json({ error: 'Error fetching items: ' + err.message });
        }

        // Process each row
        data.forEach((row, index) => {
          const purchase = {
            supplier_name: row.supplier_name || row['Supplier Name'] || row.اسم_المورد || '',
            item_name: row.item_name || row['Item Name'] || row.اسم_المنتج || '',
            quantity: parseInt(row.quantity || row.Quantity || row.الكمية || 0),
            unit_price: parseFloat(row.unit_price || row['Unit Price'] || row.سعر_الوحدة || 0),
            notes: row.notes || row.Notes || row.ملاحظات || '',
            purchase_date: row.purchase_date || row['Purchase Date'] || row.تاريخ_الشراء || null
          };

          // Validate required fields
          if (!purchase.supplier_name) {
            errors.push(`Row ${index + 1}: Supplier name is required`);
            return;
          }

          if (!purchase.item_name) {
            errors.push(`Row ${index + 1}: Item name is required`);
            return;
          }

          if (isNaN(purchase.quantity) || purchase.quantity <= 0) {
            errors.push(`Row ${index + 1}: Invalid quantity`);
            return;
          }

          if (isNaN(purchase.unit_price) || purchase.unit_price <= 0) {
            errors.push(`Row ${index + 1}: Invalid unit price`);
            return;
          }

          // Find supplier ID
          const supplier = suppliers.find(s => 
            s.name.toLowerCase() === purchase.supplier_name.toLowerCase() ||
            s.company.toLowerCase() === purchase.supplier_name.toLowerCase()
          );
          
          if (!supplier) {
            errors.push(`Row ${index + 1}: Supplier "${purchase.supplier_name}" not found. Please add the supplier first.`);
            return;
          }

          // Find item ID
          const item = items.find(i => 
            i.name.toLowerCase() === purchase.item_name.toLowerCase()
          );
          
          if (!item) {
            errors.push(`Row ${index + 1}: Item "${purchase.item_name}" not found. Please add the item first.`);
            return;
          }

          // Add IDs to purchase object
          purchase.supplier_id = supplier.id;
          purchase.item_id = item.id;
          purchase.total_price = purchase.quantity * purchase.unit_price;

          validPurchases.push(purchase);
        });

        if (errors.length > 0) {
          fs.unlinkSync(filePath);
          return res.status(400).json({ error: 'Validation errors', details: errors });
        }

        if (validPurchases.length === 0) {
          fs.unlinkSync(filePath);
          return res.status(400).json({ error: 'No valid purchases found in the file' });
        }

        // Insert valid purchases into database
        let insertedCount = 0;
        let insertErrors = [];

        db.run('BEGIN TRANSACTION');
        
        const stmt = db.prepare(`INSERT INTO purchases (supplier_id, item_id, quantity, unit_price, total_price, notes, purchase_date)
                                VALUES (?, ?, ?, ?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP))`);
        
        const updateStmt = db.prepare('UPDATE items SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');

        validPurchases.forEach((purchase, index) => {
          stmt.run([
            purchase.supplier_id, purchase.item_id, purchase.quantity, 
            purchase.unit_price, purchase.total_price, purchase.notes, purchase.purchase_date
          ], function(err) {
            if (err) {
              insertErrors.push(`Purchase ${index + 1}: ${err.message}`);
            } else {
              // Update item quantity
              updateStmt.run([purchase.quantity, purchase.item_id], function(updateErr) {
                if (updateErr) {
                  insertErrors.push(`Purchase ${index + 1} - Update item quantity: ${updateErr.message}`);
                } else {
                  insertedCount++;
                }
                
                // Check if all purchases processed
                if (insertedCount + insertErrors.length === validPurchases.length) {
                  stmt.finalize();
                  updateStmt.finalize();
                  
                  if (insertErrors.length > 0) {
                    db.run('ROLLBACK');
                    fs.unlinkSync(filePath);
                    res.status(500).json({ error: 'Database errors', details: insertErrors });
                  } else {
                    db.run('COMMIT');
                    fs.unlinkSync(filePath);
                    res.json({ 
                      message: `Successfully imported ${insertedCount} purchases`,
                      imported_count: insertedCount 
                    });
                  }
                }
              });
            }
          });
        });
      });
    });
  });
}

// Dashboard/Reports Routes
app.get('/api/dashboard/stats', (req, res) => {
  const stats = {};
  
  db.serialize(() => {
    // Total items
    db.get('SELECT COUNT(*) as total_items FROM items', (err, row) => {
      if (!err) stats.total_items = row.total_items;
    });
    
    // Low stock items
    db.get('SELECT COUNT(*) as low_stock_items FROM items WHERE quantity <= min_stock_level', (err, row) => {
      if (!err) stats.low_stock_items = row.low_stock_items;
    });
    
    // Total customers
    db.get('SELECT COUNT(*) as total_customers FROM customers', (err, row) => {
      if (!err) stats.total_customers = row.total_customers;
    });
    
    // Total sales this month
    db.get(`SELECT COUNT(*) as monthly_sales, COALESCE(SUM(total_price), 0) as monthly_revenue 
            FROM sales WHERE date(sale_date) >= date('now', 'start of month')`, (err, row) => {
      if (!err) {
        stats.monthly_sales = row.monthly_sales;
        stats.monthly_revenue = row.monthly_revenue;
      }
      res.json(stats);
    });
  });
});

// Catch all handler for React app
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'client/build', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error(err.message);
    }
    console.log('Database connection closed.');
    process.exit(0);
  });
});