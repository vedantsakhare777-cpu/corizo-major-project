/* VERISE – Admin panel (Person 4). Must load AFTER app.js. */

// Only a logged-in admin may see this page.
const isAdmin = !!sessionStorage.getItem('verise_admin');
if (!isAdmin) location.href = 'admin-login.html';
document.getElementById('adminWrap').hidden = !isAdmin;

const ORDER_STATUSES = ['Order Placed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

/* ---------- data helpers ---------- */
const getOrders = () => read('orders', []);
const saveOrders = list => write('orders', list);
const getAdminProducts = () => read('verise_products', PRODUCTS);
const saveProducts = list => write('verise_products', list);
const orderTotal = o => Number(o.total) || 0;

const tableHTML = (heads, rows) => `
  <div class="tbl-wrap"><table>
    <thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.join('')}</tbody>
  </table></div>`;

/* ---------- panels ---------- */
function showPanel(name) {
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('show', p.id === 'p-' + name));
  document.querySelectorAll('.side [data-panel]').forEach(b =>
    b.classList.toggle('active', b.dataset.panel === name));
  renderAll();
  window.scrollTo({ top: 0 });
}

function renderAll() {
  renderDashboard();
  renderProductsTable();
  renderCustomers();
  renderOrders();
}

/* ---------- dashboard ---------- */
function renderDashboard() {
  const orders = getOrders();
  const revenue = orders.filter(o => o.status !== 'Cancelled').reduce((s, o) => s + orderTotal(o), 0);

  document.getElementById('stats').innerHTML = [
    ['Products', getAdminProducts().length],
    ['Customers', getUsers().length],
    ['Orders', orders.length],
    ['Revenue', rupee(revenue)]
  ].map(([label, value]) => `<div class="stat"><small>${label}</small><b>${value}</b></div>`).join('');

  document.getElementById('recentOrders').innerHTML = orders.length
    ? tableHTML(['Order ID', 'Customer', 'Total', 'Status'], orders.slice(0, 5).map(o => `
        <tr><td><b>${esc(o.orderId)}</b></td><td>${esc(o.customer.name)}</td>
        <td>${rupee(orderTotal(o))}</td><td>${esc(o.status)}</td></tr>`))
    : '<p class="empty">No orders yet.</p>';
}

/* ---------- add / edit product ---------- */
document.getElementById('apCat').innerHTML =
  CATEGORIES.map(c => `<option>${esc(c[0])}</option>`).join('');

function resetProductForm() {
  document.getElementById('productForm').reset();
  document.getElementById('apId').value = '';
  document.getElementById('formTitle').textContent = 'Add product';
  document.getElementById('saveBtn').textContent = 'Add product';
  document.getElementById('cancelEdit').hidden = true;
  ['apName', 'apPrice', 'apMrp', 'apStock', 'apImg'].forEach(id => setErr(id, ''));
}

function editProduct(id) {
  const p = getAdminProducts().find(x => x.id === id);
  if (!p) return;

  document.getElementById('apId').value = p.id;
  document.getElementById('apName').value = p.name;
  document.getElementById('apCat').value = p.cat;
  document.getElementById('apPrice').value = p.price;
  document.getElementById('apMrp').value = p.mrp || '';
  document.getElementById('apStock').value = stockOf(p);
  document.getElementById('apImg').value = imgOf(p);
  document.getElementById('apDesc').value = descOf(p);
  document.getElementById('formTitle').textContent = 'Edit product';
  document.getElementById('saveBtn').textContent = 'Save changes';
  document.getElementById('cancelEdit').hidden = false;
  showPanel('add');
}

document.getElementById('productForm').addEventListener('submit', event => {
  event.preventDefault();
  const val = id => document.getElementById(id).value.trim();

  const name = val('apName');
  const cat = val('apCat');
  const price = Number(val('apPrice'));
  const mrp = val('apMrp') === '' ? 0 : Number(val('apMrp'));
  const stock = Number(val('apStock'));
  const img = val('apImg');
  const desc = val('apDesc');
  let ok = true;

  const check = (id, bad, text) => { setErr(id, bad ? text : ''); if (bad) ok = false; };
  check('apName', name.length < 2, 'Enter the product name.');
  check('apPrice', !(price > 0), 'Enter a price greater than 0.');
  check('apMrp', mrp !== 0 && mrp < price, 'MRP must be 0 (no discount) or higher than the price.');
  check('apStock', !Number.isInteger(stock) || stock < 1, 'Enter a stock of 1 or more.');
  check('apImg', !/^https?:\/\/\S+$/i.test(img), 'Enter a valid image URL starting with http:// or https://');
  if (!ok) return;

  const list = getAdminProducts();
  const id = Number(document.getElementById('apId').value);

  if (id) {
    const p = list.find(x => x.id === id);
    Object.assign(p, { name, cat, price, mrp, stock, img, desc });
  } else {
    const newId = list.reduce((max, p) => Math.max(max, p.id), 0) + 1;
    list.push({ id: newId, name, cat, price, mrp, rating: 4.0, stock, img, desc });
  }

  saveProducts(list);
  toast(id ? 'Product updated' : 'Product added');
  resetProductForm();
  showPanel('products');
});

/* ---------- view products ---------- */
function renderProductsTable() {
  const list = getAdminProducts();
  document.getElementById('productsTable').innerHTML = list.length
    ? tableHTML(['Image', 'ID', 'Name', 'Category', 'Price', 'Stock', 'Actions'], list.map(p => `
        <tr>
          <td><img class="thumb" src="${esc(imgOf(p))}" alt="" onerror="this.style.visibility='hidden'"></td>
          <td>${p.id}</td>
          <td>${esc(p.name)}</td>
          <td>${esc(p.cat)}</td>
          <td>${rupee(p.price)}</td>
          <td>${stockOf(p)}</td>
          <td>
            <button class="row-btn" onclick="editProduct(${p.id})">Edit</button>
            <button class="row-btn del" onclick="deleteProduct(${p.id})">Delete</button>
          </td>
        </tr>`))
    : '<p class="empty">No products yet. Use "Add Product" to create one.</p>';
}

function deleteProduct(id) {
  const p = getAdminProducts().find(x => x.id === id);
  if (!p || !confirm('Delete "' + p.name + '"?')) return;
  saveProducts(getAdminProducts().filter(x => x.id !== id));
  renderAll();
  toast('Product deleted');
}

/* ---------- view customers ---------- */
function renderCustomers() {
  const users = getUsers();
  const orders = getOrders();

  document.getElementById('customersTable').innerHTML = users.length
    ? tableHTML(['Name', 'Email', 'Mobile', 'Joined', 'Orders', 'Total spent'], users.map(u => {
        const mine = orders.filter(o => o.userEmail === u.email);
        const spent = mine.filter(o => o.status !== 'Cancelled').reduce((s, o) => s + orderTotal(o), 0);
        const joined = u.joined ? new Date(u.joined).toLocaleDateString('en-IN') : '—';
        return `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(u.phone || '—')}</td>
                <td>${joined}</td><td>${mine.length}</td><td>${rupee(spent)}</td></tr>`;
      }))
    : '<p class="empty">No customers have registered yet.</p>';
}

/* ---------- view orders + update status ---------- */
function renderOrders() {
  const orders = getOrders();

  document.getElementById('ordersTable').innerHTML = orders.length
    ? tableHTML(['Order ID', 'Date', 'Customer', 'Address', 'Items', 'Total', 'Status'], orders.map(o => `
        <tr>
          <td><b>${esc(o.orderId)}</b></td>
          <td>${esc(o.orderDate)}</td>
          <td>${esc(o.customer.name)}<br><small>${esc(o.customer.phone)}</small></td>
          <td class="wrap-cell">${esc(o.customer.address)}, ${esc(o.customer.city)} - ${esc(o.customer.pincode)}</td>
          <td class="wrap-cell">${o.products.map(p => esc(p.name) + ' × ' + p.quantity).join('<br>')}</td>
          <td>${rupee(orderTotal(o))}</td>
          <td>
            <select class="status" onchange="updateStatus('${esc(o.orderId)}', this.value)">
              ${ORDER_STATUSES.map(s => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </td>
        </tr>`))
    : '<p class="empty">No orders have been placed yet.</p>';
}

function updateStatus(orderId, status) {
  const orders = getOrders();
  const order = orders.find(o => o.orderId === orderId);
  if (!order) return;
  order.status = status;
  saveOrders(orders);
  renderDashboard();
  toast('Order status updated');
}

/* ---------- start ---------- */
renderAll();
