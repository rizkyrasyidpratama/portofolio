/**
 * PORTFOLIO FETCH ENGINE (Latihan 6 - INT-1)
 * Asynchronous Data Integrator & DOM Renderer
 *
 * Fitur:
 *  - GET skills, projects, certificates dari backend Laravel (+ skeleton, empty & error state)
 *  - Debounced live search untuk proyek
 *  - POST form kontak (spinner, validasi 422 inline, toast)
 *  - Widget statistik GitHub (API publik eksternal)
 */
console.log("Portfolio Fetch Engine Loaded");

// ============================================================
// KONFIGURASI
// ============================================================
const API_BASE_URL = "/api/portfolio";
const GITHUB_USERNAME = "rizkyrasyidpratama";
const FALLBACK_IMG = "https://placehold.co/640x360?text=No+Image";
const CONTACT_FIELDS = ["sender_name", "sender_email", "subject", "body"];

let allProjects = []; // cache hasil fetch untuk live search

// ============================================================
// HELPER UMUM
// ============================================================
const $ = (id) => document.getElementById(id);

/** Cegah XSS: semua data dari API di-escape sebelum masuk ke innerHTML. */
function escapeHTML(value) {
    return String(value ?? "").replace(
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
}

/** Hanya izinkan URL http(s). Mengembalikan null jika tidak valid. */
function safeUrl(url) {
    if (!url) return null;
    try {
        const u = new URL(url, window.location.origin);
        return ["http:", "https:"].includes(u.protocol) ? u.href : null;
    } catch {
        return null;
    }
}

function debounce(fn, delay = 400) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
}

/** GET ke backend, mengembalikan isi properti `data`. */
async function apiGet(path) {
    const res = await fetch(`${API_BASE_URL}${path}`, {
        headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data ?? [];
}

// ============================================================
// STATE UI: SKELETON, EMPTY, ERROR
// ============================================================
function renderSkeleton(containerId, type, count) {
    const container = $(containerId);
    if (!container) return;

    const bar = "bg-slate-200 dark:bg-slate-700 rounded";
    const templates = {
        skill: `
      <div class="animate-pulse bg-white dark:bg-slate-800 p-4 rounded-xl shadow flex items-center gap-3">
        <div class="w-9 h-9 ${bar}"></div>
        <div class="flex-1 space-y-2"><div class="h-3 ${bar} w-2/3"></div><div class="h-3 ${bar} w-1/3"></div></div>
      </div>`,
        project: `
      <div class="animate-pulse bg-white dark:bg-slate-800 rounded-xl overflow-hidden shadow">
        <div class="w-full aspect-video ${bar} rounded-none"></div>
        <div class="p-5 space-y-3">
          <div class="h-4 ${bar} w-1/2"></div>
          <div class="h-3 ${bar} w-full"></div>
          <div class="h-3 ${bar} w-5/6"></div>
          <div class="flex gap-2"><div class="h-5 ${bar} w-16 rounded-full"></div><div class="h-5 ${bar} w-16 rounded-full"></div></div>
        </div>
      </div>`,
        certificate: `
      <div class="animate-pulse bg-white dark:bg-slate-800 rounded-xl p-5 shadow border-l-4 border-slate-300 dark:border-slate-600 space-y-2">
        <div class="h-4 ${bar} w-3/4"></div><div class="h-3 ${bar} w-1/2"></div><div class="h-3 ${bar} w-1/4"></div>
      </div>`,
    };
    container.innerHTML = templates[type].repeat(count);
}

function renderEmpty(containerId, message) {
    const container = $(containerId);
    if (!container) return;
    container.innerHTML = `
    <div class="col-span-full text-center py-10 text-slate-500 dark:text-slate-400">
      <div class="text-4xl mb-2">📭</div>
      <p>${escapeHTML(message)}</p>
    </div>`;
}

function renderError(containerId, message, retryFn) {
    const container = $(containerId);
    if (!container) return;
    container.innerHTML = `
    <div class="col-span-full text-center py-10 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300">
      <div class="text-4xl mb-2">⚠️</div>
      <p class="mb-3">${escapeHTML(message)}</p>
      <button type="button" class="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 active:scale-95 transition">Coba Lagi</button>
    </div>`;
    container.querySelector("button")?.addEventListener("click", retryFn);
}

// ============================================================
// TOAST
// ============================================================
function showToast(message, type = "success") {
    const box = $("toast-container");
    if (!box) return;

    const color = type === "success" ? "bg-emerald-600" : "bg-red-600";
    const toast = document.createElement("div");
    toast.className = `pointer-events-auto max-w-sm px-4 py-3 rounded-lg shadow-lg text-white text-sm ${color} transition-all duration-300 opacity-0 -translate-y-2`;
    toast.setAttribute("role", type === "success" ? "status" : "alert");
    toast.textContent = message;
    box.appendChild(toast);

    requestAnimationFrame(() =>
        toast.classList.remove("opacity-0", "-translate-y-2"),
    );
    setTimeout(() => {
        toast.classList.add("opacity-0", "-translate-y-2");
        setTimeout(() => toast.remove(), 300);
    }, 4500);
}

// ============================================================
// SKILLS
// ============================================================
function levelBadge(level) {
    if (level === null || level === undefined || level === "") return "";
    const text = String(level);
    const key = text.toLowerCase();
    let label = text;
    let cls =
        "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200";

    if (/^\d+$/.test(text)) {
        const n = Number(text);
        label = `${n}%`;
        cls =
            n >= 80
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-200"
                : n >= 50
                  ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200"
                  : "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200";
    } else if (/expert|advanced|mahir|lanjut/.test(key)) {
        cls =
            "bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-200";
    } else if (/intermediate|menengah|madya/.test(key)) {
        cls =
            "bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200";
    } else if (/beginner|dasar|pemula|basic/.test(key)) {
        cls =
            "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200";
    }
    return `<span class="inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${cls}">${escapeHTML(label)}</span>`;
}

function iconHTML(icon, name) {
    const initials = escapeHTML(
        String(name || "?")
            .slice(0, 2)
            .toUpperCase(),
    );
    const initialsBox = `<span class="w-9 h-9 shrink-0 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">${initials}</span>`;
    if (!icon) return initialsBox;

    const value = String(icon).trim();
    if (
        /^(https?:)?\/\//.test(value) ||
        /\.(svg|png|jpe?g|webp|gif)$/i.test(value)
    ) {
        const url = safeUrl(value);
        return url
            ? `<img src="${escapeHTML(url)}" alt="" class="w-9 h-9 shrink-0 object-contain" loading="lazy" onerror="this.style.display='none'">`
            : initialsBox;
    }
    if (value.length <= 4) {
        return `<span class="w-9 h-9 shrink-0 flex items-center justify-center text-2xl">${escapeHTML(value)}</span>`;
    }
    return initialsBox;
}

function skillCard(skill) {
    return `
    <div class="bg-white dark:bg-slate-800 p-4 rounded-xl shadow flex items-center gap-3">
      ${iconHTML(skill.icon, skill.name)}
      <div class="min-w-0">
        <p class="text-sm font-semibold truncate">${escapeHTML(skill.name)}</p>
        <p class="text-xs text-slate-500 dark:text-slate-400 truncate">${escapeHTML(skill.category)}</p>
        ${levelBadge(skill.level)}
      </div>
    </div>`;
}

async function loadSkills() {
    renderSkeleton("skills-container", "skill", 8);
    try {
        const skills = await apiGet("/skills");
        if (!skills.length)
            return renderEmpty(
                "skills-container",
                "Data keahlian belum tersedia.",
            );
        $("skills-container").innerHTML = skills.map(skillCard).join("");
    } catch (err) {
        console.error("Gagal memuat skills:", err);
        renderError(
            "skills-container",
            "Gagal memuat data keahlian. Periksa koneksi atau server.",
            loadSkills,
        );
    }
}

// ============================================================
// PROJECTS (+ DEBOUNCED SEARCH)
// ============================================================
function projectCard(p) {
    const thumb = safeUrl(p.thumbnail_url) || FALLBACK_IMG;
    const demo = safeUrl(p.demo_url);
    const github = safeUrl(p.github_url);
    const tags = (p.skills || [])
        .map(
            (s) =>
                `<span class="px-2 py-1 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200">#${escapeHTML(s.name)}</span>`,
        )
        .join("");
    const link = (href, label) =>
        `<a href="${escapeHTML(href)}" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 hover:underline">${label}</a>`;
    const featured = p.is_featured
        ? '<span class="absolute top-3 left-3 px-2 py-1 rounded-full bg-amber-400 text-slate-900 text-xs font-semibold shadow">★ Unggulan</span>'
        : "";

    return `
    <article class="bg-white dark:bg-slate-800 rounded-xl overflow-hidden shadow hover:shadow-lg transition">
      <div class="relative">
        <img src="${escapeHTML(thumb)}" alt="Tangkapan layar ${escapeHTML(p.title)}" loading="lazy"
             onerror="this.onerror=null;this.src='${FALLBACK_IMG}'"
             class="w-full aspect-video object-cover" />
        ${featured}
      </div>
      <div class="p-5">
        <h3 class="font-semibold text-lg mb-2">${escapeHTML(p.title)}</h3>
        <p class="text-sm text-slate-600 dark:text-slate-400 mb-3 line-clamp-3">${escapeHTML(p.summary || p.description || "")}</p>
        <div class="flex flex-wrap gap-2 mb-4 text-xs">${tags}</div>
        <div class="flex gap-4 text-sm font-medium">
          ${demo ? link(demo, "Live Preview") : ""}
          ${github ? link(github, "GitHub") : ""}
        </div>
      </div>
    </article>`;
}

function renderProjects(list, keyword = "") {
    const container = $("projects-container");
    if (!container) return;
    if (!list.length) {
        return renderEmpty(
            "projects-container",
            keyword
                ? `Tidak ada proyek yang cocok dengan "${keyword}".`
                : "Data proyek belum tersedia.",
        );
    }
    container.innerHTML = list.map(projectCard).join("");
}

function filterProjects(keyword) {
    const q = keyword.trim().toLowerCase();
    const result = !q
        ? allProjects
        : allProjects.filter((p) =>
              [
                  p.title,
                  p.summary,
                  p.description,
                  ...(p.skills || []).map((s) => s.name),
              ].some((v) =>
                  String(v ?? "")
                      .toLowerCase()
                      .includes(q),
              ),
          );
    renderProjects(result, keyword.trim());
}

async function loadProjects() {
    renderSkeleton("projects-container", "project", 3);
    try {
        allProjects = await apiGet("/projects");
        renderProjects(allProjects);
    } catch (err) {
        console.error("Gagal memuat projects:", err);
        renderError(
            "projects-container",
            "Gagal memuat data proyek. Periksa koneksi atau server.",
            loadProjects,
        );
    }
}

// ============================================================
// CERTIFICATES
// ============================================================
function yearOf(date) {
    if (!date) return "";
    const y = new Date(date).getFullYear();
    return Number.isNaN(y) ? String(date) : y;
}

function certificateCard(c) {
    const url = safeUrl(c.credential_url);
    return `
    <div class="bg-white dark:bg-slate-800 rounded-xl p-5 shadow border-l-4 border-indigo-500">
      <h3 class="font-semibold">${escapeHTML(c.title)}</h3>
      <p class="text-sm text-slate-600 dark:text-slate-400">${escapeHTML(c.issuer)}</p>
      <p class="text-sm text-indigo-600 dark:text-indigo-400">${escapeHTML(yearOf(c.issued_date))}</p>
      ${url ? `<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer" class="inline-block mt-2 text-xs text-indigo-600 dark:text-indigo-400 hover:underline">Lihat kredensial</a>` : ""}
    </div>`;
}

async function loadCertificates() {
    renderSkeleton("certificates-container", "certificate", 2);
    try {
        const certs = await apiGet("/certificates");
        if (!certs.length)
            return renderEmpty(
                "certificates-container",
                "Data sertifikat belum tersedia.",
            );
        $("certificates-container").innerHTML = certs
            .map(certificateCard)
            .join("");
    } catch (err) {
        console.error("Gagal memuat certificates:", err);
        renderError(
            "certificates-container",
            "Gagal memuat data sertifikat. Periksa koneksi atau server.",
            loadCertificates,
        );
    }
}

// ============================================================
// FORM KONTAK (POST + VALIDASI 422 INLINE)
// ============================================================
function clearFormErrors(form) {
    CONTACT_FIELDS.forEach((name) => {
        const msg = form.querySelector(`[data-error-for="${name}"]`);
        if (msg) {
            msg.textContent = "";
            msg.classList.add("hidden");
        }
        form.elements[name]?.classList.remove("ring-2", "ring-red-500");
    });
}

function showFieldErrors(form, errors) {
    let firstInvalid = null;
    CONTACT_FIELDS.forEach((name) => {
        const messages = errors[name];
        if (!messages || !messages.length) return;
        const msg = form.querySelector(`[data-error-for="${name}"]`);
        if (msg) {
            msg.textContent = messages[0];
            msg.classList.remove("hidden");
        }
        form.elements[name]?.classList.add("ring-2", "ring-red-500");
        firstInvalid = firstInvalid || form.elements[name];
    });
    firstInvalid?.focus();
}

function setSubmitting(isLoading) {
    const btn = $("contact-submit");
    if (!btn) return;
    btn.disabled = isLoading;
    $("contact-spinner")?.classList.toggle("hidden", !isLoading);
    const label = $("contact-submit-label");
    if (label) label.textContent = isLoading ? "Mengirim..." : "Kirim Pesan";
}

function initContactForm() {
    const form = $("contact-form");
    if (!form) return;

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        clearFormErrors(form);

        const payload = Object.fromEntries(
            CONTACT_FIELDS.map((name) => [
                name,
                form.elements[name].value.trim(),
            ]),
        );

        setSubmitting(true);
        try {
            const res = await fetch(`${API_BASE_URL}/messages`, {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            });

            let data = null;
            try {
                data = await res.json();
            } catch {
                /* respons bukan JSON */
            }

            if (res.status === 422) {
                showFieldErrors(form, data?.errors || {});
                showToast(
                    data?.message ||
                        "Validasi gagal. Periksa kembali isian Anda.",
                    "error",
                );
                return;
            }
            if (res.status === 429) {
                showToast(
                    "Terlalu banyak percobaan. Silakan tunggu sekitar satu menit lalu coba lagi.",
                    "error",
                );
                return;
            }
            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            showToast("Pesan Anda berhasil terkirim!", "success");
            form.reset();
        } catch (err) {
            console.error("Gagal mengirim pesan:", err);
            showToast(
                "Tidak dapat terhubung ke server. Silakan coba lagi.",
                "error",
            );
        } finally {
            setSubmitting(false);
        }
    });
}

// ============================================================
// GITHUB STATS (API PUBLIK EKSTERNAL)
// ============================================================
async function loadGitHubStats(username) {
    const box = $("github-stats-container");
    if (!box) return;

    box.innerHTML =
        '<div class="animate-pulse h-10 w-64 rounded-full bg-slate-200 dark:bg-slate-700"></div>';
    try {
        const res = await fetch(
            `https://api.github.com/users/${encodeURIComponent(username)}`,
            {
                headers: { Accept: "application/vnd.github+json" },
            },
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const u = await res.json();

        const avatar = safeUrl(u.avatar_url);
        const profile = safeUrl(u.html_url) || "#";
        box.innerHTML = `
      <a href="${escapeHTML(profile)}" target="_blank" rel="noopener noreferrer"
         class="inline-flex items-center gap-3 pl-1 pr-4 py-1 rounded-full bg-slate-900 dark:bg-slate-700 text-white text-sm shadow hover:bg-slate-800 transition">
        ${avatar ? `<img src="${escapeHTML(avatar)}" alt="Avatar ${escapeHTML(u.login)}" class="w-8 h-8 rounded-full" />` : ""}
        <span class="font-medium">@${escapeHTML(u.login)}</span>
        <span class="text-slate-400">•</span>
        <span>${escapeHTML(u.public_repos)} repo</span>
        <span class="text-slate-400">•</span>
        <span>${escapeHTML(u.followers)} followers</span>
      </a>`;
    } catch (err) {
        console.warn("Widget GitHub tidak dapat dimuat:", err);
        box.innerHTML = ""; // gagal diam-diam: widget ini hanya pelengkap
    }
}

// ============================================================
// INISIALISASI
// ============================================================
document.addEventListener("DOMContentLoaded", () => {
    loadSkills();
    loadProjects();
    loadCertificates();
    loadGitHubStats(GITHUB_USERNAME);

    $("search-project")?.addEventListener(
        "input",
        debounce((e) => filterProjects(e.target.value), 400),
    );
    initContactForm();
});
