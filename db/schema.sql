-- Online Book Reselling: database specification (SRS 2.0, Appendix B.2)
-- MySQL 8 (InnoDB, utf8mb4). Run with:  npm run db:init   (in server/)
CREATE DATABASE IF NOT EXISTS bookstore CHARACTER SET utf8mb4;
USE bookstore;

-- Table B.2: registered customers (buy and sell)
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  login_id VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,          -- bcrypt hash (REQ-5)
  phone VARCHAR(30) NOT NULL,
  address VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table B.3: administrators (created by the developers only: scripts/createAdmin.js)
CREATE TABLE admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(80) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table B.4
CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table B.5: one row per physical book offered for sale
CREATE TABLE books (
  id INT AUTO_INCREMENT PRIMARY KEY,
  seller_id INT NOT NULL,
  category_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  author VARCHAR(150) NOT NULL,
  isbn VARCHAR(20) NULL,
  description TEXT NULL,
  book_condition ENUM('New','Like New','Good','Acceptable') NOT NULL,
  price DECIMAL(10,2) NOT NULL,                 -- EGP, positive (REQ-36)
  image VARCHAR(255) NOT NULL,                  -- path like /uploads/abc123.jpg
  status ENUM('Available','Sold') NOT NULL DEFAULT 'Available',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES users(id),
  FOREIGN KEY (category_id) REFERENCES categories(id),
  CONSTRAINT chk_books_price CHECK (price > 0),
  INDEX idx_books_status_created (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table B.6: books in a cart; quantity is always 1 (REQ-19)
CREATE TABLE cart_items (
  user_id INT NOT NULL,
  book_id INT NOT NULL,
  added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, book_id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (book_id) REFERENCES books(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table B.7: one row per confirmed purchase
-- payment_method: SIMULATED is the value stored for Online Payment through the payment gateway.
-- status: Placed (confirmed), Pending Payment (online payment not confirmed yet), Payment Failed.
CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  buyer_id INT NOT NULL,
  ship_name VARCHAR(100) NOT NULL,
  ship_address VARCHAR(255) NOT NULL,
  ship_city VARCHAR(80) NOT NULL,
  ship_phone VARCHAR(30) NOT NULL,
  payment_method ENUM('COD','SIMULATED') NOT NULL,
  total DECIMAL(10,2) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Placed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (buyer_id) REFERENCES users(id),
  INDEX idx_orders_buyer_created (buyer_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table B.8: books of an order; a book is in at most one order item (BR-3)
CREATE TABLE order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  book_id INT NOT NULL UNIQUE,
  seller_id INT NOT NULL,
  price_at_purchase DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (book_id) REFERENCES books(id),
  FOREIGN KEY (seller_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table B.9: one row per sold book; read-only (REQ-49)
CREATE TABLE transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  book_id INT NOT NULL UNIQUE,
  buyer_id INT NOT NULL,
  seller_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_method ENUM('COD','SIMULATED') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (book_id) REFERENCES books(id),
  FOREIGN KEY (buyer_id) REFERENCES users(id),
  FOREIGN KEY (seller_id) REFERENCES users(id),
  INDEX idx_transactions_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Initial categories (SRS 6, final list is TBD-3)
INSERT INTO categories (name) VALUES ('Fiction'),('Non-Fiction'),('Science'),('Technology'),('Education'),('History'),('Children'),('Other');
