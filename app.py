import io
import os
import sqlite3
from typing import Optional, List
from datetime import datetime

from fastapi import FastAPI, UploadFile, File, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
import pandas as pd

DB_PATH = os.path.join(os.path.dirname(__file__), "inventory.db")

app = FastAPI(title="Inventory Management System (FastAPI)")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ========== DB helpers ==========

def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_conn()
    cur = conn.cursor()

    # Items
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS items (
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
        )
        """
    )

    # Customers
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS customers (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          email TEXT UNIQUE,
          phone TEXT,
          address TEXT,
          company TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
        """
    )

    # Suppliers
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS suppliers (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          email TEXT,
          phone TEXT,
          address TEXT,
          company TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
        """
    )

    # Sales
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS sales (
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
        )
        """
    )

    # Purchases
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS purchases (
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
        )
        """
    )

    conn.commit()
    conn.close()


@app.on_event("startup")
def startup():
    os.makedirs(os.path.join(os.path.dirname(__file__), "uploads"), exist_ok=True)
    init_db()


# ========== Schemas ==========

class ItemBase(BaseModel):
    name: str
    category: str = Field(default="Equipment")
    quantity: int = 0
    price: float = 0.0
    supplier: Optional[str] = ""
    location: Optional[str] = ""
    description: Optional[str] = ""
    serial_number: Optional[str] = ""
    expiry_date: Optional[str] = None
    batch_number: Optional[str] = ""
    min_stock_level: int = 10


class ItemCreate(ItemBase):
    pass


class ItemUpdate(ItemBase):
    pass


class ItemOut(ItemBase):
    id: int
    created_at: Optional[str] = None
    updated_at: Optional[str] = None


class Customer(BaseModel):
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    company: Optional[str] = None


class Supplier(BaseModel):
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    company: Optional[str] = None


class SaleIn(BaseModel):
    customer_id: int
    item_id: int
    quantity: int
    unit_price: float
    notes: Optional[str] = None


class PurchaseIn(BaseModel):
    supplier_id: int
    item_id: int
    quantity: int
    unit_price: float
    notes: Optional[str] = None


# ========== Items ==========

@app.get("/api/items", response_model=List[ItemOut])
def list_items():
    conn = get_conn()
    rows = conn.execute("SELECT * FROM items ORDER BY created_at DESC").fetchall()
    conn.close()
    return [dict(row) for row in rows]


@app.get("/api/items/low-stock", response_model=List[ItemOut])
def low_stock():
    conn = get_conn()
    rows = conn.execute(
        "SELECT * FROM items WHERE quantity <= min_stock_level ORDER BY quantity ASC"
    ).fetchall()
    conn.close()
    return [dict(row) for row in rows]


@app.post("/api/items", response_model=dict)
def create_item(item: ItemCreate):
    if item.category not in ["Equipment", "Spare Parts", "Accessories"]:
        item.category = "Equipment"
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO items (name, category, quantity, price, supplier, location, description, serial_number, expiry_date, batch_number, min_stock_level)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            item.name,
            item.category,
            item.quantity,
            item.price,
            item.supplier,
            item.location,
            item.description,
            item.serial_number,
            item.expiry_date,
            item.batch_number,
            item.min_stock_level,
        ),
    )
    conn.commit()
    last_id = cur.lastrowid
    conn.close()
    return {"id": last_id, "message": "Item created successfully"}


@app.put("/api/items/{id}", response_model=dict)
def update_item(id: int, item: ItemUpdate):
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        UPDATE items
        SET name=?, category=?, quantity=?, price=?, supplier=?, location=?, description=?, serial_number=?, expiry_date=?, batch_number=?, min_stock_level=?, updated_at=CURRENT_TIMESTAMP
        WHERE id=?
        """,
        (
            item.name,
            item.category,
            item.quantity,
            item.price,
            item.supplier,
            item.location,
            item.description,
            item.serial_number,
            item.expiry_date,
            item.batch_number,
            item.min_stock_level,
            id,
        ),
    )
    conn.commit()
    conn.close()
    return {"message": "Item updated successfully"}


@app.delete("/api/items/{id}", response_model=dict)
def delete_item(id: int):
    conn = get_conn()
    conn.execute("DELETE FROM items WHERE id=?", (id,))
    conn.commit()
    conn.close()
    return {"message": "Item deleted successfully"}


# ======== Bulk Import (CSV / Excel) ========
@app.post("/api/items/bulk-import", response_model=dict)
async def bulk_import(file: UploadFile = File(...)):
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".csv", ".xlsx", ".xls"]:
        raise HTTPException(status_code=400, detail="Only Excel (.xlsx, .xls) and CSV files are allowed!")

    try:
        content = await file.read()
        if ext == ".csv":
            df = pd.read_csv(io.BytesIO(content))
        else:
            df = pd.read_excel(io.BytesIO(content))

        def pick(row, *keys, default=""):
            for k in keys:
                if k in row and pd.notna(row[k]):
                    return row[k]
            return default

        valid = []
        errors = []
        records = df.fillna("").to_dict(orient="records")
        for idx, row in enumerate(records):
            item = {
                "name": pick(row, "name", "Name", "اسم_المنتج"),
                "category": pick(row, "category", "Category", "الفئة") or "Equipment",
                "quantity": int(float(pick(row, "quantity", "Quantity", "الكمية", default=0) or 0)),
                "price": float(pick(row, "price", "Price", "السعر", default=0) or 0),
                "supplier": pick(row, "supplier", "Supplier", "المورد"),
                "location": pick(row, "location", "Location", "الموقع"),
                "description": pick(row, "description", "Description", "الوصف"),
                "serial_number": pick(row, "serial_number", "Serial Number", "الرقم_التسلسلي"),
                "expiry_date": pick(row, "expiry_date", "Expiry Date", "تاريخ_الانتهاء") or None,
                "batch_number": pick(row, "batch_number", "Batch Number", "رقم_الدفعة"),
                "min_stock_level": int(float(pick(row, "min_stock_level", "Min Stock Level", "الحد_الأدنى", default=10) or 10)),
            }

            if not item["name"]:
                errors.append(f"Row {idx+1}: Name is required")
                continue
            if item["category"] not in ["Equipment", "Spare Parts", "Accessories"]:
                item["category"] = "Equipment"
            if item["quantity"] < 0:
                errors.append(f"Row {idx+1}: Invalid quantity")
                continue
            if item["price"] < 0:
                errors.append(f"Row {idx+1}: Invalid price")
                continue
            valid.append(item)

        if errors:
            raise HTTPException(status_code=400, detail={"error": "Validation errors", "details": errors})

        if not valid:
            raise HTTPException(status_code=400, detail="No valid items found in the file")

        conn = get_conn()
        cur = conn.cursor()
        try:
            cur.execute("BEGIN")
            for it in valid:
                cur.execute(
                    """
                    INSERT INTO items (name, category, quantity, price, supplier, location, description, serial_number, expiry_date, batch_number, min_stock_level)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        it["name"],
                        it["category"],
                        it["quantity"],
                        it["price"],
                        it["supplier"],
                        it["location"],
                        it["description"],
                        it["serial_number"],
                        it["expiry_date"],
                        it["batch_number"],
                        it["min_stock_level"],
                    ),
                )
            conn.commit()
        except Exception as e:
            conn.rollback()
            conn.close()
            raise HTTPException(status_code=500, detail=f"Database error: {e}")
        conn.close()

        return {"message": f"Successfully imported {len(valid)} items", "imported_count": len(valid)}
    finally:
        await file.close()


# ======== Export Endpoints (Excel) ========
@app.get("/api/items/export/low-stock")
def export_low_stock():
    conn = get_conn()
    rows = conn.execute(
        "SELECT * FROM items WHERE quantity <= min_stock_level ORDER BY quantity ASC"
    ).fetchall()
    conn.close()
    df = pd.DataFrame([dict(r) for r in rows])
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name="Low Stock Items")
    output.seek(0)
    headers = {"Content-Disposition": 'attachment; filename="low-stock-items.xlsx"'}
    return StreamingResponse(output, headers=headers, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")


@app.get("/api/items/export/equipment")
def export_equipment():
    conn = get_conn()
    rows = conn.execute(
        "SELECT * FROM items WHERE category = 'Equipment' ORDER BY name ASC"
    ).fetchall()
    conn.close()
    df = pd.DataFrame([dict(r) for r in rows])
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name="Equipment Items")
    output.seek(0)
    headers = {"Content-Disposition": 'attachment; filename="equipment-items.xlsx"'}
    return StreamingResponse(output, headers=headers, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")


# ========== Customers ==========
@app.get("/api/customers")
def list_customers():
    conn = get_conn()
    rows = conn.execute("SELECT * FROM customers ORDER BY created_at DESC").fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.post("/api/customers")
def create_customer(c: Customer):
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO customers (name, email, phone, address, company) VALUES (?, ?, ?, ?, ?)",
        (c.name, c.email, c.phone, c.address, c.company),
    )
    conn.commit()
    last = cur.lastrowid
    conn.close()
    return {"id": last, "message": "Customer created successfully"}


@app.put("/api/customers/{id}")
def update_customer(id: int, c: Customer):
    conn = get_conn()
    conn.execute(
        "UPDATE customers SET name=?, email=?, phone=?, address=?, company=? WHERE id=?",
        (c.name, c.email, c.phone, c.address, c.company, id),
    )
    conn.commit()
    conn.close()
    return {"message": "Customer updated successfully"}


@app.delete("/api/customers/{id}")
def delete_customer(id: int):
    conn = get_conn()
    conn.execute("DELETE FROM customers WHERE id=?", (id,))
    conn.commit()
    conn.close()
    return {"message": "Customer deleted successfully"}


@app.get("/api/customers/{id}/sales")
def customer_sales(
    id: int,
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
):
    query = (
        "SELECT s.*, i.name as item_name, i.category, c.name as customer_name "
        "FROM sales s "
        "LEFT JOIN items i ON s.item_id = i.id "
        "LEFT JOIN customers c ON s.customer_id = c.id "
        "WHERE s.customer_id = ?"
    )
    params: List = [id]
    if start_date and end_date:
        query += " AND DATE(s.sale_date) BETWEEN DATE(?) AND DATE(?)"
        params += [start_date, end_date]
    elif start_date:
        query += " AND DATE(s.sale_date) >= DATE(?)"
        params.append(start_date)
    elif end_date:
        query += " AND DATE(s.sale_date) <= DATE(?)"
        params.append(end_date)
    query += " ORDER BY s.sale_date DESC"

    conn = get_conn()
    rows = conn.execute(query, params).fetchall()
    conn.close()

    total_sales = sum(r["total_price"] for r in rows) if rows else 0
    total_quantity = sum(r["quantity"] for r in rows) if rows else 0
    unique_items = len({r["item_id"] for r in rows}) if rows else 0

    return {
        "sales": [dict(r) for r in rows],
        "summary": {
            "total_sales": total_sales,
            "total_quantity": total_quantity,
            "unique_items": unique_items,
            "transaction_count": len(rows),
        },
    }


# ========== Suppliers ==========
@app.get("/api/suppliers")
def list_suppliers():
    conn = get_conn()
    rows = conn.execute("SELECT * FROM suppliers ORDER BY created_at DESC").fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.post("/api/suppliers")
def create_supplier(s: Supplier):
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO suppliers (name, email, phone, address, company) VALUES (?, ?, ?, ?, ?)",
        (s.name, s.email, s.phone, s.address, s.company),
    )
    conn.commit()
    last = cur.lastrowid
    conn.close()
    return {"id": last, "message": "Supplier created successfully"}


# ========== Sales ==========
@app.get("/api/sales")
def list_sales():
    conn = get_conn()
    rows = conn.execute(
        """
        SELECT s.*, c.name as customer_name, i.name as item_name
        FROM sales s
        LEFT JOIN customers c ON s.customer_id = c.id
        LEFT JOIN items i ON s.item_id = i.id
        ORDER BY s.sale_date DESC
        """
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.post("/api/sales")
def create_sale(s: SaleIn):
    total_price = s.quantity * s.unit_price
    conn = get_conn()
    try:
        conn.execute("BEGIN")
        conn.execute(
            "INSERT INTO sales (customer_id, item_id, quantity, unit_price, total_price, notes) VALUES (?, ?, ?, ?, ?, ?)",
            (s.customer_id, s.item_id, s.quantity, s.unit_price, total_price, s.notes),
        )
        conn.execute(
            "UPDATE items SET quantity = quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            (s.quantity, s.item_id),
        )
        conn.commit()
    except Exception as e:
        conn.rollback()
        conn.close()
        raise HTTPException(status_code=500, detail=str(e))
    conn.close()
    return {"message": "Sale recorded successfully"}


# ========== Purchases ==========
@app.get("/api/purchases")
def list_purchases():
    conn = get_conn()
    rows = conn.execute(
        """
        SELECT p.*, s.name as supplier_name, i.name as item_name
        FROM purchases p
        LEFT JOIN suppliers s ON p.supplier_id = s.id
        LEFT JOIN items i ON p.item_id = i.id
        ORDER BY p.purchase_date DESC
        """
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.post("/api/purchases")
def create_purchase(p: PurchaseIn):
    total_price = p.quantity * p.unit_price
    conn = get_conn()
    try:
        conn.execute("BEGIN")
        conn.execute(
            "INSERT INTO purchases (supplier_id, item_id, quantity, unit_price, total_price, notes) VALUES (?, ?, ?, ?, ?, ?)",
            (p.supplier_id, p.item_id, p.quantity, p.unit_price, total_price, p.notes),
        )
        conn.execute(
            "UPDATE items SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            (p.quantity, p.item_id),
        )
        conn.commit()
    except Exception as e:
        conn.rollback()
        conn.close()
        raise HTTPException(status_code=500, detail=str(e))
    conn.close()
    return {"message": "Purchase recorded successfully"}


@app.post("/api/purchases/bulk-import")
async def purchases_bulk_import(file: UploadFile = File(...)):
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".csv", ".xlsx", ".xls"]:
        raise HTTPException(status_code=400, detail="Only Excel (.xlsx, .xls) and CSV files are allowed!")

    try:
        content = await file.read()
        if ext == ".csv":
            df = pd.read_csv(io.BytesIO(content))
        else:
            df = pd.read_excel(io.BytesIO(content))
        df = df.fillna("")

        def pick(row, *keys, default=""):
            for k in keys:
                if k in row and pd.notna(row[k]) and str(row[k]).strip() != "":
                    return str(row[k]).strip()
            return default

        # Load suppliers and items maps
        conn = get_conn()
        suppliers = conn.execute("SELECT id, name, company FROM suppliers").fetchall()
        items = conn.execute("SELECT id, name FROM items").fetchall()
        supplier_map = {}
        for s in suppliers:
            supplier_map[str(s["name"]).lower()] = s["id"]
            if s["company"]:
                supplier_map[str(s["company"]).lower()] = s["id"]
        item_map = {str(i["name"]).lower(): i["id"] for i in items}

        valid = []
        errors = []
        for idx, row in enumerate(df.to_dict(orient="records")):
            supplier_name = pick(row, "supplier_name", "Supplier Name", "اسم_المورد")
            item_name = pick(row, "item_name", "Item Name", "اسم_المنتج")
            try:
                quantity = int(float(pick(row, "quantity", "Quantity", "الكمية", default=0) or 0))
            except Exception:
                quantity = 0
            try:
                unit_price = float(pick(row, "unit_price", "Unit Price", "سعر_الوحدة", default=0) or 0)
            except Exception:
                unit_price = 0.0
            notes = pick(row, "notes", "Notes", "ملاحظات")
            purchase_date = pick(row, "purchase_date", "Purchase Date", "تاريخ_الشراء") or None

            if not supplier_name:
                errors.append(f"Row {idx+1}: Supplier name is required")
                continue
            if not item_name:
                errors.append(f"Row {idx+1}: Item name is required")
                continue
            if quantity <= 0:
                errors.append(f"Row {idx+1}: Invalid quantity")
                continue
            if unit_price <= 0:
                errors.append(f"Row {idx+1}: Invalid unit price")
                continue

            supplier_id = supplier_map.get(supplier_name.lower())
            if not supplier_id:
                errors.append(f"Row {idx+1}: Supplier '{supplier_name}' not found. Please add the supplier first.")
                continue
            item_id = item_map.get(item_name.lower())
            if not item_id:
                errors.append(f"Row {idx+1}: Item '{item_name}' not found. Please add the item first.")
                continue

            valid.append({
                "supplier_id": supplier_id,
                "item_id": item_id,
                "quantity": quantity,
                "unit_price": unit_price,
                "notes": notes,
                "purchase_date": purchase_date
            })

        if errors:
            raise HTTPException(status_code=400, detail={"error": "Validation errors", "details": errors})
        if not valid:
            raise HTTPException(status_code=400, detail="No valid purchases found in the file")

        try:
            conn.execute("BEGIN")
            for p in valid:
                total_price = p["quantity"] * p["unit_price"]
                conn.execute(
                    "INSERT INTO purchases (supplier_id, item_id, quantity, unit_price, total_price, notes, purchase_date) VALUES (?, ?, ?, ?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP))",
                    (p["supplier_id"], p["item_id"], p["quantity"], p["unit_price"], total_price, p["notes"], p["purchase_date"]),
                )
                conn.execute(
                    "UPDATE items SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                    (p["quantity"], p["item_id"]),
                )
            conn.commit()
        except Exception as e:
            conn.rollback()
            conn.close()
            raise HTTPException(status_code=500, detail=f"Database error: {e}")
        finally:
            conn.close()

        return {"message": f"Successfully imported {len(valid)} purchases", "imported_count": len(valid)}
    finally:
        await file.close()


# ========== Dashboard ==========
@app.get("/api/dashboard/stats")
def dashboard_stats():
    stats = {}
    conn = get_conn()
    row = conn.execute("SELECT COUNT(*) as total_items FROM items").fetchone()
    stats["total_items"] = row["total_items"] if row else 0
    row = conn.execute("SELECT COUNT(*) as low_stock_items FROM items WHERE quantity <= min_stock_level").fetchone()
    stats["low_stock_items"] = row["low_stock_items"] if row else 0
    row = conn.execute("SELECT COUNT(*) as total_customers FROM customers").fetchone()
    stats["total_customers"] = row["total_customers"] if row else 0
    row = conn.execute(
        "SELECT COUNT(*) as monthly_sales, COALESCE(SUM(total_price), 0) as monthly_revenue FROM sales WHERE date(sale_date) >= date('now', 'start of month')"
    ).fetchone()
    stats["monthly_sales"] = row["monthly_sales"] if row else 0
    stats["monthly_revenue"] = row["monthly_revenue"] if row else 0
    conn.close()
    return stats


# ملاحظة: أثناء التطوير اترك React يعمل على 3000 وFastAPI على 5000. للإنتاج، يمكن عمل build و تقديمه عبر StaticFiles.