DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS products;

CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price > 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
 image TEXT NOT NULL DEFAULT '/anh/mac-dinh.svg',
  description TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('quan_ly', 'nhan_vien'))
);

CREATE TABLE sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  expires_at INTEGER NOT NULL
);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cod', 'chuyen_khoan')),
  paid INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'moi' CHECK (status IN ('moi', 'dang_giao', 'hoan_thanh', 'huy')),
  created_at TEXT NOT NULL DEFAULT (datetime('now', '+7 hours'))
);

CREATE TABLE order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  product_name TEXT NOT NULL,
  price INTEGER NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0)
);

INSERT INTO products (name, category, price, stock, image, description) VALUES
  ('Kẹo dẻo trái cây', 'Kẹo', 25000, 50, '/anh/keo-deo.jpg', 'Gói 200g, nhiều vị trái cây.'),
  ('Kẹo mút cầu vồng', 'Kẹo', 10000, 100, '/anh/keo-mut.jpg', 'Kẹo mút nhiều màu, vị ngọt nhẹ.'),
  ('Bánh quy bơ', 'Bánh', 45000, 40, '/anh/banh-quy.jpg', 'Hộp 300g, giòn và thơm bơ.'),
  ('Bánh bông lan', 'Bánh', 35000, 30, '/anh/banh-bong-lan.jpg', 'Mềm xốp, dùng trong ngày.'),
  ('Bánh donut', 'Bánh', 20000, 35, '/anh/banh-donut.jpg', 'Phủ đường, một chiếc.'),
  ('Sô cô la sữa', 'Sô cô la', 55000, 25, '/anh/so-co-la.jpg', 'Thanh 150g.'),
  ('Bánh cupcake', 'Bánh', 30000, 20, '/anh/banh-cupcake.jpg', 'Kem tươi vị dâu.'),
  ('Kẹo mật ong', 'Kẹo', 28000, 45, '/anh/keo-mat-ong.jpg', 'Gói 180g, vị mật ong gừng.');