/**
 * ADMIN CRUD ENGINE (Latihan 7)
 * Operasi RESTful terproteksi Laravel Sanctum (Bearer Token).
 */
const TOKEN = localStorage.getItem("admin_token");
const $ = (id) => document.getElementById(id);
const esc = (v) =>
    String(v ?? "").replace(
        /[&<>"']/g,
        (c) =>
            ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;",
            })[c],
    );
const FIELDS = [
    "title",
    "summary",
    "description",
    "thumbnail_url",
    "demo_url",
    "github_url",
    "skill_ids",
];

let deleteTarget = null;
let alertTimer;

function forceLogin() {
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_name");
    window.location.replace("/admin/login");
}

/** fetch terautentikasi; 401 (token hilang/kedaluwarsa) otomatis kembali ke login. */
async function api(path, { method = "GET", body } = {}) {
    const res = await fetch(path, {
        method,
        headers: {
            Accept: "application/json",
            Authorization: `Bearer ${TOKEN}`,
            ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 401) {
        forceLogin();
        throw new Error("Unauthenticated");
    }
    let data = null;
    try {
        data = await res.json();
    } catch {
        /* bukan JSON */
    }
    return { ok: res.ok, status: res.status, data };
}

function showAlert(type, message) {
    const box = $("dashboard-alert");
    box.className =
        "mb-6 p-4 rounded-xl text-sm font-medium border " +
        (type === "success"
            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
            : "bg-red-50 text-red-700 border-red-200");
    box.textContent = message;
    clearTimeout(alertTimer);
    alertTimer = setTimeout(() => box.classList.add("hidden"), 6000);
}

function toggleModal(id, open) {
    const modal = $(id);
    modal.classList.toggle("hidden", !open);
    modal.classList.toggle("flex", open);
}

// ---------- READ ----------
async function loadProjects() {
    const body = $("projects-table-body");
    try {
        const { ok, data } = await api("/api/admin/projects");
        if (!ok) throw new Error("HTTP error");
        const projects = data.data || [];
        if (!projects.length) {
            body.innerHTML =
                '<tr><td colspan="4" class="text-center py-6 text-slate-400">Belum ada proyek. Klik tombol + Tambah Proyek Baru.</td></tr>';
            return;
        }
        body.innerHTML = projects
            .map(
                (p) => `
      <tr class="hover:bg-slate-50/80 transition-colors">
        <td class="py-4 px-4">
          <div class="font-semibold text-slate-800">${esc(p.title)}${p.is_featured ? ' <span class="text-amber-500">★</span>' : ""}</div>
          <div class="text-xs text-slate-400">/${esc(p.slug)}</div>
        </td>
        <td class="py-4 px-4 text-xs text-slate-600 max-w-xs">${esc(p.summary)}</td>
        <td class="py-4 px-4"><div class="flex flex-wrap gap-1">${
            (p.skills || [])
                .map(
                    (s) =>
                        `<span class="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-xs rounded-full">${esc(s.name)}</span>`,
                )
                .join("") || "-"
        }</div></td>
        <td class="py-4 px-4 text-right space-x-2 whitespace-nowrap">
          <button data-action="edit" data-id="${p.id}" class="px-2.5 py-1 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 text-xs font-semibold rounded-md">Edit</button>
          <button data-action="delete" data-id="${p.id}" data-title="${esc(p.title)}" class="px-2.5 py-1 bg-red-50 text-red-600 hover:bg-red-100 text-xs font-semibold rounded-md">Hapus</button>
        </td>
      </tr>`,
            )
            .join("");
    } catch (err) {
        console.error(err);
        body.innerHTML =
            '<tr><td colspan="4" class="text-center py-6 text-red-500">Gagal memuat data dari server.</td></tr>';
    }
}

async function loadSkillOptions() {
    try {
        const res = await fetch("/api/portfolio/skills", {
            headers: { Accept: "application/json" },
        });
        const { data } = await res.json();
        $("skills-options").innerHTML = data
            .map(
                (s) => `
      <label class="flex items-center gap-2 text-xs text-slate-700">
        <input type="checkbox" name="skill" value="${s.id}" class="rounded border-slate-300 text-indigo-600"> ${esc(s.name)}
      </label>`,
            )
            .join("");
    } catch {
        $("skills-options").innerHTML =
            '<span class="text-xs text-red-500 col-span-2">Gagal memuat daftar keahlian.</span>';
    }
}

// ---------- FORM ----------
function clearErrors() {
    $("form-error").classList.add("hidden");
    FIELDS.forEach((f) => {
        const p = document.querySelector(`[data-error-for="${f}"]`);
        p.textContent = "";
        p.classList.add("hidden");
    });
}

function showErrors(errors = {}, message = "") {
    let any = false;
    FIELDS.forEach((f) => {
        const key = Object.keys(errors).find(
            (k) => k === f || k.startsWith(f + "."),
        );
        if (!key) return;
        const p = document.querySelector(`[data-error-for="${f}"]`);
        p.textContent = errors[key][0];
        p.classList.remove("hidden");
        any = true;
    });
    if (!any && message) {
        $("form-error").textContent = message;
        $("form-error").classList.remove("hidden");
    }
}

function openCreate() {
    $("form-project").reset();
    $("project-id").value = "";
    $("modal-title").textContent = "Tambah Proyek Baru";
    clearErrors();
    toggleModal("project-modal", true);
}

async function openEdit(id) {
    try {
        const { ok, data } = await api(`/api/admin/projects/${id}`);
        if (!ok) throw new Error("HTTP error");
        const p = data.data;
        $("form-project").reset();
        clearErrors();
        $("project-id").value = p.id;
        $("f-title").value = p.title;
        $("f-summary").value = p.summary || "";
        $("f-description").value = p.description || "";
        $("f-thumbnail_url").value = p.thumbnail_url || "";
        $("f-demo_url").value = p.demo_url || "";
        $("f-github_url").value = p.github_url || "";
        $("f-is_featured").checked = !!p.is_featured;
        document.querySelectorAll('input[name="skill"]').forEach((i) => {
            i.checked = (p.skill_ids || []).includes(Number(i.value));
        });
        $("modal-title").textContent = "Edit Proyek: " + p.title;
        toggleModal("project-modal", true);
    } catch (e) {
        showAlert("error", "Gagal memuat detail proyek untuk diedit.");
    }
}

// ---------- CREATE / UPDATE ----------
async function saveProject(e) {
    e.preventDefault();
    clearErrors();
    const id = $("project-id").value;
    const payload = {
        title: $("f-title").value.trim(),
        summary: $("f-summary").value.trim(),
        description: $("f-description").value.trim(),
        thumbnail_url: $("f-thumbnail_url").value.trim() || null,
        demo_url: $("f-demo_url").value.trim() || null,
        github_url: $("f-github_url").value.trim() || null,
        is_featured: $("f-is_featured").checked,
        skill_ids: [
            ...document.querySelectorAll('input[name="skill"]:checked'),
        ].map((i) => Number(i.value)),
    };

    const btn = $("btn-save-project");
    btn.disabled = true;
    btn.textContent = "Menyimpan...";
    try {
        const { ok, status, data } = await api(
            id ? `/api/admin/projects/${id}` : "/api/admin/projects",
            { method: id ? "PUT" : "POST", body: payload },
        );
        if (ok) {
            toggleModal("project-modal", false);
            showAlert(
                "success",
                data.message || "Data proyek berhasil disimpan!",
            );
            loadProjects();
        } else if (status === 422) {
            showErrors(data.errors, data.message);
        } else {
            showErrors({}, data?.message || "Gagal menyimpan proyek.");
        }
    } catch (err) {
        if (err.message !== "Unauthenticated")
            showErrors({}, "Terjadi kesalahan jaringan.");
    }
    btn.disabled = false;
    btn.textContent = "Simpan Proyek";
}

// ---------- DELETE ----------
function openDelete(id, title) {
    deleteTarget = id;
    $("delete-title").textContent = `"${title}"`;
    toggleModal("delete-modal", true);
}

async function confirmDelete() {
    if (!deleteTarget) return;
    const btn = $("btn-confirm-delete");
    btn.disabled = true;
    try {
        const { ok, data } = await api(`/api/admin/projects/${deleteTarget}`, {
            method: "DELETE",
        });
        showAlert(
            ok ? "success" : "error",
            data?.message ||
                (ok ? "Proyek berhasil dihapus." : "Gagal menghapus proyek."),
        );
        if (ok) loadProjects();
    } catch (err) {
        if (err.message !== "Unauthenticated")
            showAlert("error", "Gagal terhubung ke server saat menghapus.");
    }
    btn.disabled = false;
    deleteTarget = null;
    toggleModal("delete-modal", false);
}

// ---------- INISIALISASI ----------
if (!TOKEN) {
    forceLogin();
} else {
    const name = localStorage.getItem("admin_name");
    if (name) $("admin-greeting").textContent = `Halo, ${name}`;

    $("btn-open-create-modal").addEventListener("click", openCreate);
    $("btn-close-modal").addEventListener("click", () =>
        toggleModal("project-modal", false),
    );
    $("form-project").addEventListener("submit", saveProject);
    $("btn-cancel-delete").addEventListener("click", () => {
        deleteTarget = null;
        toggleModal("delete-modal", false);
    });
    $("btn-confirm-delete").addEventListener("click", confirmDelete);

    $("projects-table-body").addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-action]");
        if (!btn) return;
        if (btn.dataset.action === "edit") openEdit(btn.dataset.id);
        if (btn.dataset.action === "delete")
            openDelete(btn.dataset.id, btn.dataset.title);
    });

    $("btn-logout").addEventListener("click", async () => {
        try {
            await api("/api/logout", { method: "POST" });
        } catch {
            /* tetap keluar */
        }
        forceLogin();
    });

    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        toggleModal("project-modal", false);
        toggleModal("delete-modal", false);
    });

    loadSkillOptions();
    loadProjects();
}
