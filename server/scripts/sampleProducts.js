/** Sample inventory used by the seed script and the in-memory dev database. */
module.exports = [
  { name: 'Wireless Keyboard', sku: 'ELEC-KB-01', category: 'Electronics', quantity: 42, price: 1299, minimumStock: 10, supplier: 'TechSource India' },
  { name: 'Optical Mouse', sku: 'ELEC-MS-02', category: 'Electronics', quantity: 4, price: 499, minimumStock: 8, supplier: 'TechSource India' },
  { name: '24" LED Monitor', sku: 'ELEC-MN-03', category: 'Electronics', quantity: 0, price: 8499, minimumStock: 3, supplier: 'DisplayHub' },
  { name: 'USB-C Charger 65W', sku: 'ELEC-CH-04', category: 'Electronics', quantity: 27, price: 1599, minimumStock: 6, supplier: 'PowerPlus' },
  { name: 'A4 Copier Paper (500 sheets)', sku: 'STAT-PP-01', category: 'Stationery', quantity: 120, price: 329, minimumStock: 25, supplier: 'PaperMart' },
  { name: 'Ballpoint Pens (Pack of 10)', sku: 'STAT-PN-02', category: 'Stationery', quantity: 9, price: 120, minimumStock: 15, supplier: 'PaperMart' },
  { name: 'Spiral Notebook', sku: 'STAT-NB-03', category: 'Stationery', quantity: 64, price: 85, minimumStock: 20, supplier: 'PaperMart' },
  { name: 'Ergonomic Office Chair', sku: 'FURN-CH-01', category: 'Furniture', quantity: 6, price: 7499, minimumStock: 2, supplier: 'ComfortWorks' },
  { name: 'Standing Desk', sku: 'FURN-DK-02', category: 'Furniture', quantity: 2, price: 18999, minimumStock: 2, supplier: 'ComfortWorks' },
  { name: 'Green Tea (100 bags)', sku: 'PANT-GT-01', category: 'Pantry', quantity: 0, price: 349, minimumStock: 5, supplier: 'DailyFresh' },
  { name: 'Instant Coffee 200g', sku: 'PANT-CF-02', category: 'Pantry', quantity: 18, price: 549, minimumStock: 6, supplier: 'DailyFresh' },
  { name: 'Hand Sanitizer 500ml', sku: 'CLEN-HS-01', category: 'Cleaning', quantity: 31, price: 199, minimumStock: 10, supplier: 'CleanCo' },
];
