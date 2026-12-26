<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Login Administrator - Panel Portofolio</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="bg-slate-100 min-h-screen flex items-center justify-center p-4">
    <div class="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
        <div class="text-center mb-6">
            <div class="w-12 h-12 bg-indigo-600 text-white rounded-xl flex items-center justify-center mx-auto mb-3 text-xl shadow-md">🛡️</div>
            <h1 class="text-2xl font-bold text-slate-800">Login Administrator</h1>
            <p class="text-slate-500 text-sm mt-1">Masukkan kredensial admin untuk mengelola portofolio</p>
        </div>

        <div id="session-banner" class="hidden mb-4 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-lg">
            Sesi login aktif terdeteksi. <a href="/admin/dashboard" class="font-semibold underline">Buka Dashboard</a>
        </div>
        <div id="login-error" class="hidden mb-4 p-3.5 bg-red-50 border border-red-200 text-red-600 text-xs rounded-lg font-medium"></div>

        <form id="form-login" class="space-y-5">
            <div>
                <label for="email" class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">Email Administrator</label>
                <input type="email" id="email" required placeholder="admin@demo.com" class="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none">
            </div>
            <div>
                <label for="password" class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">Kata Sandi</label>
                <input type="password" id="password" required placeholder="••••••••" class="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none">
            </div>
            <button type="submit" id="btn-login" class="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold rounded-lg shadow-md transition text-sm">Masuk ke Dashboard</button>
        </form>

        <div class="mt-6 text-center">
            <a href="/" class="text-xs text-slate-500 hover:text-indigo-600">← Kembali ke Halaman Utama Portofolio</a>
        </div>
    </div>

    <script>
        const $ = (id) => document.getElementById(id);

        // Jika token sudah ada, tampilkan tautan ke dashboard (tidak dipaksa redirect).
        if (localStorage.getItem('admin_token')) $('session-banner').classList.remove('hidden');

        $('form-login').addEventListener('submit', async (e) => {
            e.preventDefault();
            const err = $('login-error'), btn = $('btn-login');
            err.classList.add('hidden');
            btn.disabled = true;
            btn.textContent = 'Memverifikasi...';

            try {
                const res = await fetch('/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                    body: JSON.stringify({ email: $('email').value.trim(), password: $('password').value }),
                });
                const data = await res.json();

                if (res.ok && data.status === 'success') {
                    localStorage.setItem('admin_token', data.data.token);
                    localStorage.setItem('admin_name', data.data.user.name);
                    window.location.href = '/admin/dashboard';
                    return;
                }
                err.textContent = data.message || 'Login gagal. Periksa kembali email dan kata sandi.';
            } catch {
                err.textContent = 'Gagal terhubung ke server backend.';
            }
            err.classList.remove('hidden');
            btn.disabled = false;
            btn.textContent = 'Masuk ke Dashboard';
        });
    </script>
</body>
</html>