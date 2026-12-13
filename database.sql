CREATE DATABASE IF NOT EXISTS lead_management;
USE lead_management;

CREATE TABLE IF NOT EXISTS leads (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_name VARCHAR(120) NOT NULL,
  mobile VARCHAR(20) NOT NULL,
  email VARCHAR(150),
  company VARCHAR(120),
  city VARCHAR(80),
  source VARCHAR(50) DEFAULT 'Website',
  interested_product VARCHAR(120),
  status ENUM('New','Contacted','Interested','Converted','Lost') DEFAULT 'New',
  assigned_to VARCHAR(100),
  follow_up_date DATE,
  remarks TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO leads
(customer_name,mobile,email,company,city,source,interested_product,status,assigned_to,follow_up_date,remarks)
VALUES
('Rahul Sharma','9876543210','rahul@example.com','Sharma Traders','Gwalior','Website','Website Design','Interested','Avinash','2026-12-15','Asked for pricing'),
('Priya Verma','9876543211','priya@example.com','PV Academy','Indore','Facebook','CRM Software','Contacted','Amit','2026-12-13','Call again'),
('Mohit Jain','9876543212','mohit@example.com','Jain Motors','Bhopal','Referral','Data Management','Converted','Avinash',NULL,'Project confirmed'),
('Neha Singh','9876543213','neha@example.com','NS Boutique','Gwalior','Instagram','E-commerce Website','New','Amit','2026-12-14','New enquiry');