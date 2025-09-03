import { database } from "./firebase.js";
import { ref, set, get, child, update, remove, push } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('admin-login-form');
    const adminUsernameInput = document.getElementById('admin-username');
    const adminPasswordInput = document.getElementById('admin-password');
    const loginErrorElement = document.getElementById('login-error');
    const logoutBtn = document.getElementById('logout-btn');
    const addProductForm = document.getElementById('add-product-form');
    const adminProductList = document.getElementById('admin-product-list');
    const productImageFileInput = document.getElementById('product-image');
    const formTitle = document.getElementById('form-title');

    let isEditingProductId = null;
    let currentAdmin = null;

    // ---------------- تسجيل الدخول ----------------
    async function handleAdminLogin(event) {
        event.preventDefault();
        const username = adminUsernameInput.value.trim();
        const password = adminPasswordInput.value.trim();

        try {
            const snapshot = await get(child(ref(database), 'admins'));
            if (!snapshot.exists()) {
                loginErrorElement.textContent = '⚠️ لا توجد بيانات مدير مسجلة.';
                return;
            }

            const admins = snapshot.val();
            let valid = false;
            for (let key in admins) {
                if (admins[key].username === username && admins[key].password === password) {
                    valid = true;
                    currentAdmin = key;
                    break;
                }
            }

            if (valid) {
                localStorage.setItem('adminLoggedIn', 'true');
                localStorage.setItem('currentAdmin', currentAdmin);
                window.location.href = 'admin_dashboard.html';
            } else {
                loginErrorElement.textContent = 'اسم المستخدم أو كلمة المرور غير صحيحة!';
            }
        } catch (err) {
            console.error(err);
            loginErrorElement.textContent = 'حدث خطأ أثناء الاتصال بقاعدة البيانات.';
        }
    }

    // ---------------- تسجيل الخروج ----------------
    function handleAdminLogout() {
        localStorage.removeItem('adminLoggedIn');
        localStorage.removeItem('currentAdmin');
        window.location.href = 'admin_login.html';
    }

    // ---------------- جلب المنتجات ----------------
    async function getProductsFromFirebase() {
        try {
            const snapshot = await get(child(ref(database), 'products'));
            return snapshot.exists() ? snapshot.val() : [];
        } catch (err) {
            console.error(err);
            return [];
        }
    }

    // ---------------- حفظ المنتج ----------------
    async function saveProductToFirebase(product) {
        if (isEditingProductId) {
            // تعديل المنتج
            await update(ref(database, 'products/' + isEditingProductId), product);
            alert('تم تحديث المنتج بنجاح!');
        } else {
            // إضافة منتج جديد
            const newProductRef = push(ref(database, 'products'));
            product.id = newProductRef.key;
            await set(newProductRef, product);
            alert('تم إضافة المنتج بنجاح!');
        }
        resetProductForm();
        renderProductsList();
    }

    // ---------------- حذف المنتج ----------------
    async function deleteProduct(productId) {
        if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) return;
        await remove(ref(database, 'products/' + productId));
        renderProductsList();
    }

    // ---------------- عرض المنتجات ----------------
    async function renderProductsList() {
        const products = await getProductsFromFirebase();
        adminProductList.innerHTML = '';
        if (Object.keys(products).length === 0) {
            adminProductList.innerHTML = '<p class="error-message">لا توجد منتجات حالياً.</p>';
            return;
        }

        for (let key in products) {
            const product = products[key];
            const item = document.createElement('div');
            item.className = 'admin-product-item';
            item.dataset.id = product.id;
            item.innerHTML = `
                <img src="${product.imageUrl}" alt="${product.name}">
                <div class="admin-product-info">
                    <h4>${product.name}</h4>
                    <p>${product.description || 'لا يوجد وصف'}</p>
                    <p><strong>السعر:</strong> ${product.price}$</p>
                </div>
                <div class="admin-product-actions">
                    <button class="edit-btn" title="تعديل"><i class="fas fa-edit"></i></button>
                    <button class="delete-btn" title="حذف"><i class="fas fa-trash-alt"></i></button>
                </div>
            `;
            item.querySelector('.edit-btn').addEventListener('click', () => handleEditProduct(product));
            item.querySelector('.delete-btn').addEventListener('click', () => deleteProduct(product.id));
            adminProductList.appendChild(item);
        }
    }

    // ---------------- تعديل المنتج ----------------
    function handleEditProduct(product) {
        document.getElementById('product-name').value = product.name;
        document.getElementById('product-description').value = product.description || '';
        document.getElementById('product-price').value = product.price;
        productImageFileInput.value = '';
        isEditingProductId = product.id;
        formTitle.textContent = 'تعديل المنتج';
        addProductForm.querySelector('button[type="submit"]').textContent = 'تحديث المنتج';
    }

    // ---------------- إعادة ضبط النموذج ----------------
    function resetProductForm() {
        isEditingProductId = null;
        formTitle.textContent = 'إضافة منتج جديد';
        addProductForm.reset();
        addProductForm.querySelector('button[type="submit"]').textContent = 'إضافة المنتج';
    }

    // ---------------- التعامل مع النموذج ----------------
    addProductForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('product-name').value.trim();
        const description = document.getElementById('product-description').value.trim();
        const price = parseFloat(document.getElementById('product-price').value);
        const imageFile = productImageFileInput.files[0];

        if (!name || isNaN(price)) {
            alert('الرجاء إدخال اسم المنتج والسعر.');
            return;
        }

        if (!imageFile && !isEditingProductId) {
            alert('الرجاء اختيار صورة للمنتج.');
            return;
        }

        let imageUrl = '';

        if (imageFile) {
            const reader = new FileReader();
            reader.onload = async function (e) {
                imageUrl = e.target.result;
                await saveProductToFirebase({ name, description, price, imageUrl, id: isEditingProductId || '' });
            };
            reader.readAsDataURL(imageFile);
        } else {
            await saveProductToFirebase({ name, description, price, imageUrl: '', id: isEditingProductId });
        }
    });

    // ---------------- تسجيل الدخول والخروج ----------------
    loginForm?.addEventListener('submit', handleAdminLogin);
    logoutBtn?.addEventListener('click', handleAdminLogout);

    // ---------------- التحقق من تسجيل الدخول ----------------
    if (window.location.pathname.includes('admin_dashboard.html')) {
        if (localStorage.getItem('adminLoggedIn') !== 'true') {
            window.location.href = 'admin_login.html';
        } else {
            renderProductsList();
        }
    }
});

