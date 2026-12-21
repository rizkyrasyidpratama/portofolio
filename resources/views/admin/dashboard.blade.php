<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard Admin - Kelola Proyek</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-50 min-h-screen">
    <header class="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div class="flex items-center gap-3">
                <span class="text-xl">⚡</span>
                <span class="font-bold text-slate-800 text-lg">Panel Portofolio</span>
                <span class="bg-indigo-100 text-indigo-700 text-xs px-2 py-0.5 rounded-full font-semibold">Admin</span>
            </div>
            <div class="flex items-center gap-4">
                <span id="admin-greeting" class="text-xs text-slate-600 hidden sm:inline">Halo, Admin</span>
                <button id="btn-logout" class="text-xs px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 font-semibold rounded-lg transition-colors">Keluar (Logout)</button>
            </div>
        </div>
    </header>

    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
                <h1 class="text-2xl font-bold text-slate-800">Kelola Koleksi Proyek</h1>
                <p class="text-sm text-slate-500">Tambah, ubah, atau hapus proyek yang tampil di website publik.</p>
            </div>
            <button id="btn-open-create-modal" class="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors">+ Tambah Proyek Baru</button>
        </div>

        <div id="dashboard-alert" class="hidden mb-6 p-4 rounded-xl text-sm font-medium"></div>

        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse text-sm">
                    <thead>
                        <tr class="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs uppercase tracking-wider">
                            <th class="py-3.5 px-4">Judul Proyek</th>
                            <th class="py-3.5 px-4">Ringkasan</th>
                            <th class="py-3.5 px-4">Keahlian</th>
                            <th class="py-3.5 px-4 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody id="projects-table-body" class="divide-y divide-slate-100">
                        <tr><td colspan="4" class="text-center py-8 text-slate-400">Memuat data proyek dari server...</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    </main>

    <!-- MODAL FORM (TAMBAH / EDIT) -->
    <div id="project-modal" class="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-30 hidden items-center justify-center p-4">
        <div class="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-6 border border-slate-100">
            <h2 id="modal-title" class="text-xl font-bold text-slate-800 mb-4">Tambah Proyek Baru</h2>
            <div id="form-error" class="hidden mb-4 p-3 bg-red-50 border border-red-200 text-red-600 text-xs rounded-lg font-medium"></div>
            <form id="form-project" class="space-y-4" novalidate>
                <input type="hidden" id="project-id">
                <div>
                    <label for="f-title" class="block text-xs font-semibold text-slate-700 mb-1">Judul Proyek *</label>
                    <input type="text" id="f-title" class="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none">
                    <p data-error-for="title" class="hidden mt-1 text-xs text-red-600"></p>
                </div>
                <div>
                    <label for="f-summary" class="block text-xs font-semibold text-slate-700 mb-1">Ringkasan Singkat *</label>
                    <input type="text" id="f-summary" class="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none">
                    <p data-error-for="summary" class="hidden mt-1 text-xs text-red-600"></p>
                </div>
                <div>
                    <label for="f-description" class="block text-xs font-semibold text-slate-700 mb-1">Deskripsi Lengkap *</label>
                    <textarea id="f-description" rows="3" class="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"></textarea>
                    <p data-error-for="description" class="hidden mt-1 text-xs text-red-600"></p>
                </div>
                <div>
                    <label for="f-thumbnail_url" class="block text-xs font-semibold text-slate-700 mb-1">URL Gambar (Thumbnail)</label>
                    <input type="url" id="f-thumbnail_url" placeholder="https://..." class="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none">
                    <p data-error-for="thumbnail_url" class="hidden mt-1 text-xs text-red-600"></p>
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label for="f-demo_url" class="block text-xs font-semibold text-slate-700 mb-1">URL Demo</label>
                        <input type="url" id="f-demo_url" placeholder="https://..." class="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none">
                        <p data-error-for="demo_url" class="hidden mt-1 text-xs text-red-600"></p>
                    </div>
                    <div>
                        <label for="f-github_url" class="block text-xs font-semibold text-slate-700 mb-1">URL GitHub</label>
                        <input type="url" id="f-github_url" placeholder="https://github.com/..." class="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none">
                        <p data-error-for="github_url" class="hidden mt-1 text-xs text-red-600"></p>
                    </div>
                </div>
                <div>
                    <span class="block text-xs font-semibold text-slate-700 mb-2">Keahlian yang Dipakai</span>
                    <div id="skills-options" class="grid grid-cols-2 gap-2"></div>
                    <p data-error-for="skill_ids" class="hidden mt-1 text-xs text-red-600"></p>
                </div>
                <label class="flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" id="f-is_featured" class="rounded border-slate-300 text-indigo-600">
                    Tandai sebagai proyek unggulan
                </label>
                <div class="flex justify-end gap-3 pt-4 border-t border-slate-100">
                    <button type="button" id="btn-close-modal" class="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium">Batal</button>
                    <button type="submit" id="btn-save-project" class="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg text-sm font-semibold shadow-sm">Simpan Proyek</button>
                </div>
            </form>
        </div>
    </div>

    <!-- MODAL KONFIRMASI HAPUS -->
    <div id="delete-modal" class="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 hidden items-center justify-center p-4">
        <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 border border-slate-100 text-center">
            <div class="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3 text-xl">⚠️</div>
            <h3 class="text-lg font-bold text-slate-800 mb-2">Konfirmasi Hapus</h3>
            <p class="text-xs text-slate-500 mb-6">Apakah Anda yakin ingin menghapus proyek <strong id="delete-title" class="text-slate-700"></strong>? Tindakan ini tidak dapat dibatalkan.</p>
            <div class="flex justify-center gap-3">
                <button type="button" id="btn-cancel-delete" class="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-semibold">Batal</button>
                <button type="button" id="btn-confirm-delete" class="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white rounded-lg text-xs font-semibold shadow-sm">Ya, Hapus Sekarang</button>
            </div>
        </div>
    </div>

    <script src="{{ asset('js/admin.js') }}"></script>
</body>
</html>